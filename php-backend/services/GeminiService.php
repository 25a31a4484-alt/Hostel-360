<?php
declare(strict_types=1);

/**
 * HOSTEL 360 - Server-Side Gemini API Service (PHP cURL)
 * Keeps GEMINI_API_KEY strictly on the server.
 * Strips emails, phone numbers, and Student IDs before calling Gemini.
 */
final class GeminiService
{
    public static function redactPii(string $text): string
    {
        $text = preg_replace('/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i', '[email-redacted]', $text) ?? $text;
        $text = preg_replace('/\b\d{10,13}\b/', '[number-redacted]', $text) ?? $text;
        $text = preg_replace('/\bH360-\d{4}-\d{4}\b/i', '[student-id-redacted]', $text) ?? $text;
        return substr($text, 0, 2000);
    }

    public static function generateText(string $systemInstruction, string $userInput): array
    {
        $config = require __DIR__ . '/../config/config.php';
        $apiKey = $config['gemini']['api_key'];
        $model = $config['gemini']['model'];

        if (!$apiKey) {
            return ['ok' => false, 'error' => 'GEMINI_API_KEY is not configured in server environment.'];
        }

        $url = 'https://generativelanguage.googleapis.com/v1beta/interactions';
        $payload = json_encode([
            'model' => $model,
            'system_instruction' => $systemInstruction,
            'input' => self::redactPii($userInput),
            'store' => false,
        ]);

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 20,
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json',
                'x-goog-api-key: ' . $apiKey,
            ],
            CURLOPT_POSTFIELDS => $payload,
        ]);

        $response = curl_exec($ch);
        $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr = curl_error($ch);
        curl_close($ch);

        if ($curlErr || $httpCode >= 400) {
            return ['ok' => false, 'error' => $curlErr ?: "Gemini API returned HTTP {$httpCode}"];
        }

        $decoded = json_decode((string)$response, true);
        return ['ok' => true, 'output_text' => $decoded['output_text'] ?? ''];
    }
}
