<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Méthode non autorisée.']);
    exit;
}

$branchMap = [
    'pmb-shop' => 'pmb-shop',
    'pmb-store' => 'pmb-store',
    'pmb-transport' => 'pmb-transport',
    'pmb-immobilier' => 'pmb-immo',
    'pmb-immo' => 'pmb-immo',
    'pmb-event' => 'pmb-events',
    'pmb-events' => 'pmb-events',
    'pmb-fondation' => 'pmb-fondation',
    'group' => 'group',
];

$rawBranch = strtolower(trim((string)($_POST['branchFolder'] ?? $_POST['branchId'] ?? 'group')));
if ($rawBranch === '' || !isset($branchMap[$rawBranch])) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Branche cible invalide.']);
    exit;
}
$branchFolder = $branchMap[$rawBranch];

if (!isset($_FILES['file']) || !is_array($_FILES['file'])) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Aucun fichier reçu.']);
    exit;
}

$file = $_FILES['file'];
if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Erreur lors du transfert du fichier.']);
    exit;
}

$tmpPath = (string)($file['tmp_name'] ?? '');
$size = (int)($file['size'] ?? 0);
if ($tmpPath === '' || !is_uploaded_file($tmpPath) || $size <= 0) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Fichier invalide.']);
    exit;
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = (string)$finfo->file($tmpPath);

$allowedImages = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
    'image/gif' => 'gif',
];
$allowedVideos = [
    'video/mp4' => 'mp4',
    'video/webm' => 'webm',
];

$ext = null;
$isVideo = false;
if (isset($allowedImages[$mime])) {
    $ext = $allowedImages[$mime];
    if ($size > 8 * 1024 * 1024) {
        http_response_code(413);
        echo json_encode(['ok' => false, 'error' => 'Image trop volumineuse (max 8 Mo).']);
        exit;
    }
} elseif (isset($allowedVideos[$mime])) {
    $ext = $allowedVideos[$mime];
    $isVideo = true;
    if ($size > 25 * 1024 * 1024) {
        http_response_code(413);
        echo json_encode(['ok' => false, 'error' => 'Vidéo trop volumineuse (max 25 Mo).']);
        exit;
    }
} else {
    http_response_code(415);
    echo json_encode(['ok' => false, 'error' => 'Type de fichier non autorisé.']);
    exit;
}

$uploadsRoot = __DIR__ . DIRECTORY_SEPARATOR . 'uploads';
if (!is_dir($uploadsRoot)) {
    mkdir($uploadsRoot, 0755, true);
}

$htaccessPath = $uploadsRoot . DIRECTORY_SEPARATOR . '.htaccess';
if (!file_exists($htaccessPath)) {
    @file_put_contents(
        $htaccessPath,
        "Options -Indexes -ExecCGI\n<FilesMatch \"\\.(php|phtml|php5|pl|py|jsp|asp|sh|cgi)$\">\n  Require all denied\n</FilesMatch>\n"
    );
}

$targetDir = $uploadsRoot . DIRECTORY_SEPARATOR . $branchFolder;
if (!is_dir($targetDir)) {
    mkdir($targetDir, 0755, true);
}

$safeName = ($isVideo ? 'vid_' : 'img_') . bin2hex(random_bytes(8)) . '.' . $ext;
$destPath = $targetDir . DIRECTORY_SEPARATOR . $safeName;

if (!move_uploaded_file($tmpPath, $destPath)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Échec de sauvegarde sur le serveur.']);
    exit;
}

echo json_encode([
    'ok' => true,
    'url' => '/uploads/' . $branchFolder . '/' . $safeName,
    'branchFolder' => $branchFolder,
    'mediaType' => $isVideo ? 'video' : 'image',
]);
