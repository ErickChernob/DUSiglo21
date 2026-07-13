<?php
/**
 * Plain-PHP replacement for Webflow's hosted form backend.
 * No frameworks, no Composer, no database - just mail().
 * Requires PHP with a working mail transport on the hosting account
 * (standard on Hostinger/GoDaddy shared hosting). See MIGRATION_NOTES.md.
 */

$recipient   = 'empresa@dusiglo21.com.mx';
$siteName    = 'DUSiglo21';
$isAjax      = (isset($_SERVER['HTTP_X_REQUESTED_WITH']) &&
                strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest');

function respond($ok, $message, $isAjax) {
    if ($isAjax) {
        header('Content-Type: application/json; charset=utf-8');
        http_response_code($ok ? 200 : 422);
        echo json_encode(['ok' => $ok, 'message' => $message]);
        exit;
    }
    render_page($ok, $message);
    exit;
}

function render_page($ok, $message) {
    $title = $ok ? 'Mensaje enviado' : 'No se pudo enviar el mensaje';
    http_response_code($ok ? 200 : 422);
    ?>
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title><?php echo htmlspecialchars($title); ?> | DUSiglo21</title>
  <meta content="width=device-width, initial-scale=1" name="viewport">
  <meta name="robots" content="noindex">
  <link href="css/normalize.css" rel="stylesheet" type="text/css">
  <link href="css/webflow.css" rel="stylesheet" type="text/css">
  <link href="css/dusiglo21.webflow.css" rel="stylesheet" type="text/css">
  <link href="images/favicon.png" rel="shortcut icon" type="image/x-icon">
</head>
<body>
  <div class="navbar w-nav">
    <div class="maincontainer innavbar">
      <a href="index.html" class="brand w-nav-brand"><img src="images/DUSiglo21_Blanco_v1.png" loading="lazy" sizes="100px" srcset="images/DUSiglo21_Blanco_v1-p-500.png 500w, images/DUSiglo21_Blanco_v1.png 865w" alt="DUSiglo21" class="logonavbar"></a>
    </div>
  </div>
  <div class="hero contacto">
    <div class="maincontainer contacto">
      <div class="contactotitle">
        <h1 class="main white"><?php echo $ok ? '¡Gracias!' : 'Ocurrió un problema'; ?></h1>
        <p class="bigparagraph white"><?php echo htmlspecialchars($message); ?></p>
        <a href="contacto.html" class="cta-button ghost-button inverse-ghost w-button">Volver a Contacto</a>
      </div>
    </div>
  </div>
  <div class="footer">
    <div class="copyright">Todos los derechos reservados. Dragados y Urbanizaciones Siglo 21 S.A. de C.V.</div>
  </div>
</body>
</html>
    <?php
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: contacto.html');
    exit;
}

// Honeypot: real visitors never fill this hidden field.
if (!empty($_POST['empresa_web'])) {
    respond(true, 'Su mensaje ha sido enviado.', $isAjax);
}

$nombre  = trim($_POST['Nombre'] ?? '');
$email   = trim($_POST['email'] ?? '');
$mensaje = trim($_POST['Mensaje'] ?? '');

if ($nombre === '' || $email === '' || $mensaje === '' ||
    !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(false, 'Por favor complete todos los campos con un correo válido.', $isAjax);
}

// Strip header-injection characters from the untrusted subject/name.
$safeName = str_replace(["\r", "\n"], '', $nombre);

$subject = "Nuevo mensaje de contacto de {$safeName} - {$siteName}";
$body    = "Nombre: {$nombre}\nEmail: {$email}\n\nMensaje:\n{$mensaje}\n";
$headers = "From: {$siteName} <no-reply@dusiglo21.com.mx>\r\n" .
           "Reply-To: " . str_replace(["\r", "\n"], '', $email) . "\r\n" .
           "Content-Type: text/plain; charset=utf-8\r\n";

$sent = @mail($recipient, $subject, $body, $headers);

if ($sent) {
    respond(true, 'Su mensaje ha sido enviado. Le responderemos a la brevedad.', $isAjax);
} else {
    respond(false, 'No se pudo enviar el mensaje. Intente nuevamente o escriba directamente a ' . $recipient . '.', $isAjax);
}
