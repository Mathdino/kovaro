<?php
/**
 * --------------------------------------------------------------------
 * DELETE.php — Rotina de exclusão de arquivos JSON individuais
 * --------------------------------------------------------------------
 * Este endpoint é responsável por:
 *   1. Receber o nome de um arquivo JSON a ser deletado (via GET)
 *   2. Apagar o arquivo correspondente da pasta /temp_json/
 *   3. Atualizar automaticamente o index.json, mantendo apenas os JSON
 *      válidos restantes.
 *
 * Este script é reutilizável para qualquer cliente, pois não contém
 * variáveis de marca. Toda lógica é genérica.
 * --------------------------------------------------------------------
 */

// Verifica se o parâmetro "file" foi informado
if (!isset($_GET['file'])) {
    echo 'Nenhum arquivo especificado';
    exit;
}

/**
 * basename() impede "path traversal"
 * Ex: evita que alguém tente enviar ../../../arquivo
 */
$file = basename($_GET['file']);

// Caminho da pasta onde ficam os JSONs
$dir = __DIR__ . '/temp_json/';
$path = $dir . $file;

// Verifica se o arquivo existe
if (file_exists($path)) {

    // Remove o arquivo JSON solicitado
    unlink($path);

    echo 'Arquivo deletado: ' . $file;

    /**
     * ---------------------------------------------------------------
     * REGENERAÇÃO DO index.json
     * ---------------------------------------------------------------
     * Após deletar um arquivo, o sistema precisa atualizar a lista
     * de todos os JSONs existentes.
     */

    $files = array_diff(scandir($dir), array('.', '..'));

    // Filtra somente arquivos JSON (exceto o próprio index.json)
    $json_files = array_filter($files, function ($f) {
        return pathinfo($f, PATHINFO_EXTENSION) === 'json'
            && $f !== 'index.json';
    });

    $json_files = array_values($json_files);

    // Se nenhum JSON restar, apaga index.json
    if (empty($json_files)) {
        @unlink($dir . 'index.json');

    } else {
        // Caso contrário, reescreve com a lista atualizada
        file_put_contents(
            $dir . 'index.json',
            json_encode($json_files, JSON_PRETTY_PRINT)
        );
    }

} else {
    // Caso o arquivo não exista
    echo 'Arquivo não encontrado';
}
