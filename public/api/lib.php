<?php
declare(strict_types=1);
date_default_timezone_set('Asia/Kolkata');

const DATA_DIR = __DIR__ . '/_data';
const STORE = DATA_DIR . '/enquiries.php';
const RATE = DATA_DIR . '/rate.php';
const SETTINGS = DATA_DIR . '/settings.php';
// First line of every data file: a direct web request runs this and sees nothing.
const GUARD = "<?php http_response_code(404); exit; ?>\n";

/** Runs $fn on the decoded data under an exclusive lock and saves what it leaves behind. */
function with_file(string $file, callable $fn): mixed
{
    if (!is_dir(DATA_DIR)) mkdir(DATA_DIR, 0750, true);
    $h = fopen($file, 'c+');
    if (!$h || !flock($h, LOCK_EX)) throw new RuntimeException('Storage is not writable');
    try {
        $raw = stream_get_contents($h);
        $json = str_starts_with($raw, GUARD) ? substr($raw, strlen(GUARD)) : '';
        $data = $json === '' ? [] : json_decode($json, true, 64, JSON_THROW_ON_ERROR);
        $before = $data;
        $result = $fn($data);
        if ($data !== $before) {
            $out = GUARD . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR | JSON_HEX_TAG);
            rewind($h);
            if (fwrite($h, $out) !== strlen($out)) throw new RuntimeException('Could not save');
            ftruncate($h, strlen($out));
            fflush($h);
        }
        return $result;
    } finally {
        flock($h, LOCK_UN);
        fclose($h);
    }
}

/** True when this key has already been used $max times within $window seconds. */
function limited(string $key, int $max, int $window): bool
{
    return with_file(RATE, function (array &$d) use ($key, $max, $window): bool {
        $now = time();
        foreach ($d as $k => $times) {
            $d[$k] = array_values(array_filter($times, fn($t) => $t > $now - 3600));
            if (!$d[$k]) unset($d[$k]);
        }
        $k = hash('sha256', $key . '|' . ($_SERVER['REMOTE_ADDR'] ?? ''));
        $recent = array_filter($d[$k] ?? [], fn($t) => $t > $now - $window);
        if (count($recent) >= $max) return true;
        $d[$k][] = $now;
        return false;
    });
}

function settings(): array
{
    return with_file(SETTINGS, fn(array &$d) => $d);
}
