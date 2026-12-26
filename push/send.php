<?php
// Run every hour by a cron job. Wakes each device once a day, at HOUR in its own time zone.
// The message is empty: the app on the device picks the fact, in the user's language, without repeats.
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/lib.php';
$lock = fopen(data_dir() . '/send.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) exit("already running\n");
$db = db(); $key = vapid_key(); $pub = public_key($key); $tokens = []; $due = []; $now = [];
foreach ($db->query('SELECT endpoint, tz, last, gone FROM devices') as $r) {
    $t = $now[$r['tz']] ??= new DateTimeImmutable('now', new DateTimeZone($r['tz'])); $h = (int) $t->format('G');
    // Two extra hours, so a failed attempt is tried again
    if ($h >= HOUR && $h < HOUR + 3 && $r['last'] !== $t->format('Y-m-d')) $due[] = [$r['endpoint'], $t->format('Y-m-d'), (int) $r['gone']];
}
$sent = $gone = $failed = 0;
$ok = $db->prepare('UPDATE devices SET last = ?, gone = 0 WHERE endpoint = ?'); $del = $db->prepare('DELETE FROM devices WHERE endpoint = ?'); $miss = $db->prepare('UPDATE devices SET gone = gone + 1 WHERE endpoint = ?');
foreach (array_chunk($due, 50) as $group) {
    $m = curl_multi_init(); $all = [];
    foreach ($group as [$u, $day, $g]) {
        $aud = 'https://' . parse_url($u, PHP_URL_HOST); $tokens[$aud] ??= vapid_token($key, $aud);
        $c = curl_init($u);
        curl_setopt_array($c, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => '', CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => false, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_TIMEOUT => 25,
            CURLOPT_HTTPHEADER => ['TTL: 43200', 'Urgency: normal', 'Topic: fact', 'Content-Length: 0', "Authorization: vapid t={$tokens[$aud]}, k=$pub"]]);
        curl_multi_add_handle($m, $c); $all[] = [$c, $u, $day, $g];
    }
    do { $s = curl_multi_exec($m, $run); if ($run) curl_multi_select($m, 1); } while ($run && $s === CURLM_OK);
    foreach ($all as [$c, $u, $day, $g]) {
        $code = curl_getinfo($c, CURLINFO_RESPONSE_CODE);
        if ($code >= 200 && $code < 300) { $ok->execute([$day, $u]); $sent++; }
        elseif (($code === 404 || $code === 410) && $g >= 2) { $del->execute([$u]); $gone++; } // third refusal in a row: the app was removed
        elseif ($code === 404 || $code === 410) { $miss->execute([$u]); $failed++; }
        else { $failed++; echo parse_url($u, PHP_URL_HOST) . " $code " . substr((string) curl_multi_getcontent($c), 0, 200) . "\n"; }
        curl_multi_remove_handle($m, $c);
    }
    curl_multi_close($m);
}
echo gmdate('Y-m-d H:i') . " sent $sent, removed $gone, failed $failed\n";
