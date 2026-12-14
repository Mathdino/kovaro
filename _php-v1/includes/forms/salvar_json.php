<?php
/**
 * -------------------------------------------------------------------------
 * salvar_json.php — Recepção e armazenamento de dados enviados via POST
 * -------------------------------------------------------------------------
 * Função geral:
 *   - Recebe payload JSON (via fetch() no front-end)
 *   - Valida campos essenciais (nome, email, telefone)
 *   - Enriquece os dados com metadados de servidor
 *   - Salva o JSON individualmente em /temp_json/
 *   - Atualiza/gera o index.json ordenado por data
 *   - Retorna {status: "ok"} ao final
 *
 * Este endpoint é totalmente reutilizável em qualquer projeto.
 * Basta manter a mesma estrutura de diretórios e apontar o front-end
 * para este arquivo.
 * -------------------------------------------------------------------------
 */

// Configura timezone e tipo de retorno
date_default_timezone_set('America/Sao_Paulo');
header('Content-Type: application/json; charset=UTF-8');

// -------------------------------------------------------------------------
// CORS — Permite requisições externas, independentemente do domínio
// -------------------------------------------------------------------------
$allowed_origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '*';
header("Access-Control-Allow-Origin: $allowed_origin");
header('Vary: Origin');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');
header('Access-Control-Allow-Methods: POST, OPTIONS');

// Pré-voo para requisições OPTIONS
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// -------------------------------------------------------------------------
// Valida método HTTP
// -------------------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error']);
    exit;
}

// -------------------------------------------------------------------------
// Limite de tamanho (proteção básica)
// -------------------------------------------------------------------------
$max_bytes = 1_500_000; // 1.5MB
$content_length = $_SERVER['CONTENT_LENGTH'] ?? 0;

if ($content_length > $max_bytes) {
    http_response_code(413); // Payload too large
    echo json_encode(['status' => 'error']);
    exit;
}

// -------------------------------------------------------------------------
// Lê o corpo da requisição
// -------------------------------------------------------------------------
$input = file_get_contents('php://input');

if (!$input) {
    http_response_code(400);
    echo json_encode(['status' => 'error']);
    exit;
}

$dados = json_decode($input, true);

// Valida JSON
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400);
    echo json_encode(['status' => 'error']);
    exit;
}

// -------------------------------------------------------------------------
// Campos essenciais
// - Compatível com 'Nome' ou 'nome' / 'Email' ou 'email'
// -------------------------------------------------------------------------
$nome      = trim((string)($dados['nome']      ?? $dados['Nome']      ?? ''));
$email     = trim((string)($dados['email']     ?? $dados['Email']     ?? ''));
$telefone  = trim((string)($dados['telefone']  ?? $dados['Telefone']  ?? ''));

// Monta mensagem caso esteja ausente
$mensagem  = trim((string)($dados['mensagem'] ?? $dados['Mensagem'] ?? ''));

if ($mensagem === '' && $telefone !== '') {
    $mensagem = "Telefone: " . $telefone;
    $dados['mensagem'] = $mensagem; // adiciona ao payload
}

// Valida campos obrigatórios
if ($nome === '' || $email === '' || $telefone === '') {
    http_response_code(422);
    echo json_encode(['status' => 'error']);
    exit;
}

// -------------------------------------------------------------------------
// Metadados do servidor — útil para auditoria e controle
// -------------------------------------------------------------------------
$dados['_server'] = [
    'received_at' => date('c'),
    'remote_ip'   => $_SERVER['REMOTE_ADDR'] ?? null,
    'user_agent'  => $_SERVER['HTTP_USER_AGENT'] ?? null,
    'request_id'  => bin2hex(random_bytes(8))
];

// Garante que Telefone exista com esse nome
$dados['Telefone'] = $telefone;

// -------------------------------------------------------------------------
// Diretório onde os JSONs são salvos
// -------------------------------------------------------------------------
$dir = __DIR__ . '/temp_json';

if (!is_dir($dir)) {
    if (!mkdir($dir, 0777, true) && !is_dir($dir)) {
        http_response_code(500);
        echo json_encode(['status' => 'error']);
        exit;
    }
}

// Nome do arquivo individual
$basename  = 'form_' . time() . '_' . random_int(1000, 9999);
$filename  = $dir . '/' . $basename . '.json';
$indexfile = $dir . '/index.json';

// -------------------------------------------------------------------------
// Salva arquivo JSON individual
// -------------------------------------------------------------------------
$json_pretty = json_encode(
    $dados,
    JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
);

if ($json_pretty === false) {
    http_response_code(500);
    echo json_encode(['status' => 'error']);
    exit;
}

$bytes = @file_put_contents($filename, $json_pretty, LOCK_EX);

if ($bytes === false) {
    http_response_code(500);
    echo json_encode(['status' => 'error']);
    exit;
}

// -------------------------------------------------------------------------
// Atualização do index.json (com lock de arquivo para evitar corridas)
// -------------------------------------------------------------------------
$ok = false;
$fh = @fopen($indexfile, 'c+');

if ($fh) {
    if (flock($fh, LOCK_EX)) {

        // Lista todos os JSONs exceto o próprio index.json
        $files = array_diff(scandir($dir), ['.', '..']);
        $json_files = array_values(array_filter($files, function ($f) {
            return pathinfo($f, PATHINFO_EXTENSION) === 'json'
                && $f !== 'index.json';
        }));

        // Ordena por data (mais recente primeiro)
        usort($json_files, function ($a, $b) use ($dir) {
            return filemtime($dir . '/' . $b) <=> filemtime($dir . '/' . $a);
        });

        // Reescreve o index
        ftruncate($fh, 0);
        rewind($fh);

        $ok = fwrite(
            $fh,
            json_encode($json_files, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)
        ) !== false;

        flock($fh, LOCK_UN);
    }

    fclose($fh);
}

// -------------------------------------------------------------------------
// Resposta final
// -------------------------------------------------------------------------
http_response_code(201);
echo json_encode(['status' => 'ok']);
exit;