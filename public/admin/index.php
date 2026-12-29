<?php
declare(strict_types=1);
require __DIR__ . '/../api/lib.php';
session_set_cookie_params(['httponly' => true, 'samesite' => 'Strict', 'secure' => !empty($_SERVER['HTTPS'])]);
session_start();
header("Content-Security-Policy: default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');
const STATUSES = ['New', 'Called', 'Booked', 'Closed'];

function h(mixed $s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function go(string $q = ''): never { header('Location: index.php' . $q, true, 303); exit; }

$_SESSION['csrf'] ??= bin2hex(random_bytes(16));
$in = !empty($_SESSION['admin']);
$note = $_SESSION['note'] ?? '';
unset($_SESSION['note']);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals($_SESSION['csrf'], (string) ($_POST['csrf'] ?? ''))) { http_response_code(400); exit('Page expired. Go back and reload.'); }
    $do = $_POST['do'] ?? '';
    if ($do === 'login') {
        if (limited('login', 8, 900)) $_SESSION['note'] = 'Too many tries. Wait 15 minutes.';
        elseif (password_verify((string) ($_POST['password'] ?? ''), settings()['hash'] ?? '')) {
            session_regenerate_id(true);
            $_SESSION['admin'] = true;
        } else $_SESSION['note'] = 'Wrong password.';
        go();
    }
    if (!$in) go();
    if ($do === 'logout') { $_SESSION = []; session_destroy(); go(); }
    if ($do === 'status' && in_array($_POST['status'] ?? '', STATUSES, true)) {
        with_file(STORE, function (array &$d) {
            foreach ($d as &$r) if ($r['id'] === ($_POST['id'] ?? '')) $r['status'] = $_POST['status'];
        });
        $_SESSION['note'] = 'Saved.';
    }
    if ($do === 'delete') {
        with_file(STORE, function (array &$d) { $d = array_values(array_filter($d, fn($r) => $r['id'] !== ($_POST['id'] ?? ''))); });
        $_SESSION['note'] = 'Deleted.';
    }
    if ($do === 'settings') {
        $mail = trim((string) ($_POST['notify'] ?? ''));
        $pw = (string) ($_POST['newpass'] ?? '');
        if ($mail !== '' && !filter_var($mail, FILTER_VALIDATE_EMAIL)) $_SESSION['note'] = 'That email is not valid.';
        elseif ($pw !== '' && strlen($pw) < 10) $_SESSION['note'] = 'Use at least 10 characters for the password.';
        else {
            with_file(SETTINGS, function (array &$d) use ($mail, $pw) {
                $d['notify'] = $mail;
                if ($pw !== '') $d['hash'] = password_hash($pw, PASSWORD_DEFAULT);
            });
            $_SESSION['note'] = 'Settings saved.';
        }
    }
    go(isset($_POST['back']) ? '?' . http_build_query(['s' => $_POST['back']]) : '');
}

$rows = $in ? array_reverse(with_file(STORE, fn(array &$d) => $d)) : [];
$labels = ['topic' => 'Topic', 'name' => 'Name', 'phone' => 'Phone', 'email' => 'Email', 'company' => 'Company', 'kind' => 'Sending', 'route' => 'Route',
    'fromPin' => 'From PIN', 'fromCity' => 'From city', 'pickupAddress' => 'Pickup address', 'toCountry' => 'To country', 'toCity' => 'To city', 'toPin' => 'To PIN',
    'pieces' => 'Pieces', 'weight' => 'Weight kg', 'dims' => 'Size cm', 'contents' => 'Contents', 'carrier' => 'Carrier', 'date' => 'Pickup date', 'slot' => 'Pickup time',
    'volume' => 'Monthly volume', 'message' => 'Message'];

if ($in && isset($_GET['csv'])) {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="enquiries-' . date('Y-m-d') . '.csv"');
    $o = fopen('php://output', 'w');
    fwrite($o, "\xEF\xBB\xBF");
    fputcsv($o, ['ID', 'Received', 'Status', ...array_values($labels)], ',', '"', '');
    // A leading = + - @ would run as a formula in Excel, so it is quoted.
    $safe = fn($v) => preg_match('/^[=+\-@\t\r]/', (string) $v) ? "'" . $v : $v;
    foreach ($rows as $r) fputcsv($o, array_map($safe, [$r['id'], $r['at'], $r['status'], ...array_map(fn($k) => $r[$k] ?? '', array_keys($labels))]), ',', '"', '');
    exit;
}
$s = in_array($_GET['s'] ?? '', STATUSES, true) ? $_GET['s'] : '';
$q = trim((string) ($_GET['q'] ?? ''));
$count = array_count_values(array_column($rows, 'status'));
$show = array_filter($rows, fn($r) => ($s === '' || $r['status'] === $s) && ($q === '' || mb_stripos(implode(' ', $r), $q) !== false));
$csrf = '<input type="hidden" name="csrf" value="' . h($_SESSION['csrf']) . '">';
?>
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Enquiries | Courierwaale</title><link rel="stylesheet" href="../assets/site.css"></head>
<body class="admin"><main class="wrap">
<?php if (!$in): ?>
  <form method="post" class="login"><?= $csrf ?><input type="hidden" name="do" value="login">
    <h1>Enquiries</h1>
    <?php if ($note): ?><p role="alert" class="err"><?= h($note) ?></p><?php endif ?>
    <div class="field"><label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="current-password" required autofocus></div>
    <button class="btn">Sign in</button>
  </form>
<?php else: ?>
  <header class="admin-head"><h1>Enquiries</h1>
    <a class="btn btn--quiet" href="?csv=1">Download for Excel</a>
    <form method="post"><?= $csrf ?><button class="btn btn--quiet" name="do" value="logout">Sign out</button></form></header>
  <?php if ($note): ?><p role="status"><?= h($note) ?></p><?php endif ?>
  <form class="admin-filter" method="get">
    <div class="field"><label for="q">Search name, phone, city or ID</label><input id="q" name="q" value="<?= h($q) ?>"></div>
    <div class="field"><label for="s">Status</label><select id="s" name="s"><option value="">All (<?= count($rows) ?>)</option>
      <?php foreach (STATUSES as $x): ?><option <?= $x === $s ? 'selected' : '' ?> value="<?= $x ?>"><?= $x ?> (<?= $count[$x] ?? 0 ?>)</option><?php endforeach ?></select></div>
    <button class="btn">Show</button></form>
  <?php if (!$show): ?><p><?= $rows ? 'Nothing matches this search.' : 'No enquiries yet. They will appear here as soon as someone fills a form.' ?></p><?php endif ?>
  <?php foreach ($show as $r): $wa = preg_replace('/\D/', '', $r['phone']); if (strlen($wa) === 10) $wa = '91' . $wa; ?>
  <details class="enq" <?= $r['status'] === 'New' ? 'open' : '' ?>>
    <summary><strong><?= h($r['name']) ?></strong><span><?= h($r['topic'] ?? '') ?></span><span><?= h($r['at']) ?></span><span class="st st-<?= h($r['status']) ?>"><?= h($r['status']) ?></span></summary>
    <dl><div><dt>ID</dt><dd><?= h($r['id']) ?></dd></div>
    <?php foreach ($labels as $k => $l) if (isset($r[$k]) && !in_array($k, ['name', 'topic'], true)): ?><div><dt><?= $l ?></dt><dd><?= nl2br(h($r[$k])) ?></dd></div><?php endif ?></dl>
    <div class="enq-act">
      <a class="btn" href="tel:<?= h(preg_replace('/[^\d+]/', '', $r['phone'])) ?>">Call</a>
      <a class="btn btn--quiet" target="_blank" rel="noopener" href="https://wa.me/<?= h($wa) ?>">WhatsApp</a>
      <form method="post"><?= $csrf ?><input type="hidden" name="do" value="status"><input type="hidden" name="id" value="<?= h($r['id']) ?>"><input type="hidden" name="back" value="<?= h($s) ?>">
        <label class="sr" for="st-<?= h($r['id']) ?>">Change status</label><select id="st-<?= h($r['id']) ?>" name="status"><?php foreach (STATUSES as $x): ?><option <?= $x === $r['status'] ? 'selected' : '' ?>><?= $x ?></option><?php endforeach ?></select>
        <button class="btn btn--quiet">Save</button></form>
      <details class="del"><summary>Delete</summary><form method="post"><?= $csrf ?><input type="hidden" name="do" value="delete"><input type="hidden" name="id" value="<?= h($r['id']) ?>"><button class="btn">Yes, delete for good</button></form></details>
    </div>
  </details>
  <?php endforeach ?>
  <details class="enq"><summary><strong>Settings</strong></summary>
    <form method="post" class="admin-set"><?= $csrf ?><input type="hidden" name="do" value="settings">
      <div class="field"><label for="nm">Email a copy of each enquiry to</label><input id="nm" type="email" name="notify" value="<?= h(settings()['notify'] ?? '') ?>"></div>
      <div class="field"><label for="np">New password (leave empty to keep)</label><input id="np" type="password" name="newpass" autocomplete="new-password" minlength="10"></div>
      <button class="btn">Save settings</button></form></details>
<?php endif ?>
</main></body></html>
