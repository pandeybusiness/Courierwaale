<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function reply(int $code, array $body): never
{
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') reply(405, ['error' => 'POST only']);
$raw = file_get_contents('php://input', false, null, 0, 20001);
if (strlen($raw) > 20000) reply(413, ['error' => 'Too much text. Please shorten your message.']);
$in = json_decode($raw, true);
if (!is_array($in)) reply(400, ['error' => 'The form could not be read. Please try again.']);

// Bots fill the hidden field. Answer as normal, save nothing.
if (!empty($in['website'])) reply(200, ['ok' => true, 'id' => 'CW-0']);

$limits = [
    'topic' => 40, 'name' => 80, 'phone' => 20, 'email' => 120, 'kind' => 40, 'route' => 20,
    'fromPin' => 10, 'fromCity' => 80, 'pickupAddress' => 300, 'toCountry' => 60, 'toCity' => 80, 'toPin' => 16,
    'pieces' => 6, 'weight' => 10, 'dims' => 200, 'contents' => 300, 'carrier' => 30,
    'date' => 10, 'slot' => 30, 'company' => 120, 'volume' => 40, 'message' => 1500,
];
$row = [];
foreach ($limits as $k => $max) {
    $v = $in[$k] ?? '';
    $v = is_scalar($v) ? trim(preg_replace('/[^\P{C}\n]+/u', '', (string) $v) ?? '') : '';
    if ($v !== '') $row[$k] = mb_substr($v, 0, $max);
}

$errors = [];
if (mb_strlen($row['name'] ?? '') < 2) $errors['name'] = 'Please tell us your name.';
$phone = preg_replace('/\D/', '', $row['phone'] ?? '');
if (strlen($phone) < 10 || strlen($phone) > 15) $errors['phone'] = 'Please enter a phone number we can call.';
if (isset($row['email']) && !filter_var($row['email'], FILTER_VALIDATE_EMAIL)) $errors['email'] = 'This email does not look right.';
if ($errors) reply(422, ['error' => 'Please check the marked fields.', 'fields' => $errors]);

try {
    if (limited('enquiry', 6, 600)) reply(429, ['error' => 'Too many enquiries in a few minutes. Please call us instead.']);
    $id = with_file(STORE, function (array &$d) use ($row): string {
        $taken = array_column($d, 'id');
        do $id = 'CW-' . date('ymd') . '-' . strtoupper(bin2hex(random_bytes(2)));
        while (in_array($id, $taken, true));
        $d[] = ['id' => $id, 'at' => date('Y-m-d H:i'), 'status' => 'New'] + $row;
        return $id;
    });
} catch (Throwable $e) {
    error_log('enquiry: ' . $e->getMessage());
    reply(500, ['error' => 'We could not save this. Please send it on WhatsApp or call us.']);
}

// Optional email copy; the address is set from the admin page.
$to = settings()['notify'] ?? '';
if ($to !== '') {
    $text = "New enquiry $id\n\n";
    foreach ($row as $k => $v) $text .= ucfirst($k) . ': ' . $v . "\n";
    @mail($to, "New enquiry $id", $text, "Content-Type: text/plain; charset=utf-8");
}
reply(200, ['ok' => true, 'id' => $id]);
