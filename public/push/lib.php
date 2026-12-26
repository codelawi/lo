<?php
// Shared by index.php and send.php. The key and the list of devices live OUTSIDE the website folder,
// because every publish empties that folder. No names, emails or lesson data are kept.
declare(strict_types=1);
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'lib.php') { http_response_code(404); exit; }
ini_set('display_errors', PHP_SAPI === 'cli' ? '1' : '0');

const SITE = 'https://lo.coreshop.io';
const HOUR = 10;          // local time on each user's device
const MAX_DEVICES = 20000;

function data_dir(): string {
    $d = getenv('LO_PUSH_DIR') ?: dirname(__DIR__, 2) . '/lo-push';
    if (!is_dir($d) && !@mkdir($d, 0700, true) && !is_dir($d)) throw new RuntimeException('no data folder');
    return $d;
}
function db(): PDO {
    $f = data_dir() . '/devices.sqlite';
    $db = new PDO('sqlite:' . $f, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 10]);
    @chmod($f, 0600);
    $db->exec('CREATE TABLE IF NOT EXISTS devices (endpoint TEXT PRIMARY KEY, tz TEXT NOT NULL, last TEXT NOT NULL, seen TEXT NOT NULL, gone INTEGER NOT NULL DEFAULT 0)');
    return $db;
}
function b64(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }

// The key that proves to Google, Apple and Mozilla that a message is from this site. Made once, on the server.
function vapid_key(): OpenSSLAsymmetricKey {
    $f = data_dir() . '/key.pem';
    if (!is_file($f)) {
        $lock = fopen(data_dir() . '/key.lock', 'c');  // two first visits at once must not make two keys
        if (!$lock || !flock($lock, LOCK_EX)) throw new RuntimeException('no key lock');
        clearstatcache();
        if (!is_file($f)) {
            $k = openssl_pkey_new(['private_key_type' => OPENSSL_KEYTYPE_EC, 'curve_name' => 'prime256v1']);
            if (!$k || !openssl_pkey_export($k, $pem)) throw new RuntimeException('no key');
            foreach (glob($f . '.*') ?: [] as $old) unlink($old);  // unfinished attempts
            $tmp = $f . '.new';
            if (file_put_contents($tmp, $pem) !== strlen($pem) || !chmod($tmp, 0600) || !rename($tmp, $f)) throw new RuntimeException('key not saved');
        }
        flock($lock, LOCK_UN);
    }
    $k = openssl_pkey_get_private((string) file_get_contents($f));
    if (!$k) throw new RuntimeException('bad key');
    return $k;
}
function public_key(OpenSSLAsymmetricKey $k): string {
    $e = openssl_pkey_get_details($k)['ec'];
    return b64("\x04" . str_pad($e['x'], 32, "\0", STR_PAD_LEFT) . str_pad($e['y'], 32, "\0", STR_PAD_LEFT));
}
function vapid_token(OpenSSLAsymmetricKey $k, string $aud): string {
    $in = b64('{"typ":"JWT","alg":"ES256"}') . '.' . b64(json_encode(['aud' => $aud, 'exp' => time() + 43200, 'sub' => SITE], JSON_UNESCAPED_SLASHES));
    openssl_sign($in, $der, $k, OPENSSL_ALGO_SHA256);
    // openssl gives DER, web push needs the two raw 32-byte numbers
    $p = 3; $raw = '';
    foreach ([0, 1] as $_) { $n = ord($der[$p]); $raw .= str_pad(ltrim(substr($der, $p + 1, $n), "\0"), 32, "\0", STR_PAD_LEFT); $p += $n + 2; }
    return $in . '.' . b64($raw);
}
// Only the real push services, so nobody can make this server call other addresses
function good_endpoint(string $u): bool {
    if (strlen($u) > 1000 || preg_match('/[\x00-\x20\x7f-\xff]/', $u)) return false;
    $p = parse_url($u);
    return $p && ($p['scheme'] ?? '') === 'https' && !isset($p['user']) && !isset($p['pass']) && !isset($p['port'])
        && preg_match('/^(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/', $p['host'] ?? '') === 1;
}
