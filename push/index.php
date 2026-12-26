<?php
// GET: the public key. POST {endpoint, tz, on}: add, refresh or remove this device.
declare(strict_types=1);
require __DIR__ . '/lib.php';
header('Content-Type: application/json');
header('Cache-Control: no-store');
function out(int $code, array $x): never { http_response_code($code); echo json_encode($x); exit; }
try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') out(200, ['key' => public_key(vapid_key())]);
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, ['ok' => false]);
    // Requests from other websites are refused
    $from = parse_url($_SERVER['HTTP_ORIGIN'] ?? '');
    $host = ($from['host'] ?? '') . (isset($from['port']) ? ':' . $from['port'] : '');
    if ($host !== ($_SERVER['HTTP_HOST'] ?? '')) out(403, ['ok' => false]);
    $q = json_decode((string) file_get_contents('php://input', false, null, 0, 4096), true);
    $u = is_array($q) ? ($q['endpoint'] ?? null) : null;
    if (!is_string($u) || !good_endpoint($u)) out(400, ['ok' => false]);
    $db = db();
    if (($q['on'] ?? true) === false) { $db->prepare('DELETE FROM devices WHERE endpoint = ?')->execute([$u]); out(200, ['ok' => true]); }
    $tz = is_string($q['tz'] ?? null) && in_array($q['tz'], timezone_identifiers_list(DateTimeZone::ALL_WITH_BC), true) ? $q['tz'] : 'UTC';
    $now = new DateTimeImmutable('now', new DateTimeZone($tz));
    $has = $db->prepare('SELECT 1 FROM devices WHERE endpoint = ?'); $has->execute([$u]);
    if (!$has->fetch() && (int) $db->query('SELECT COUNT(*) FROM devices')->fetchColumn() >= MAX_DEVICES) out(503, ['ok' => false]);
    // A new device has just seen its first fact, so its daily one starts tomorrow
    $db->prepare('INSERT INTO devices (endpoint, tz, last, seen) VALUES (?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET tz = excluded.tz, seen = excluded.seen, gone = 0')
       ->execute([$u, $tz, $now->format('Y-m-d'), gmdate('Y-m-d')]);
    out(200, ['ok' => true]);
} catch (Throwable $e) { error_log('lo-push: ' . $e->getMessage()); out(500, ['ok' => false]); }
