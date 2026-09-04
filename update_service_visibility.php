<?php
include 'db_connect.php';
session_start();

header('Content-Type: application/json');

if (!isset($_SESSION['email'])) {
    echo json_encode(['success' => false, 'message' => 'User not logged in.']);
    exit();
}

$logged_in_email = $_SESSION['email'];

// Get JSON input
$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['email']) || !isset($input['visible'])) {
    echo json_encode(['success' => false, 'message' => 'Invalid input.']);
    exit();
}

$service_email = $input['email'];
$visible = $input['visible'] ? 1 : 0;

// Verify that the logged-in user is the owner of the service
if ($logged_in_email !== $service_email) {
    echo json_encode(['success' => false, 'message' => 'Unauthorized.']);
    exit();
}

// Update the visible status in the services table
$sql = "UPDATE services SET visible = ? WHERE email = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("is", $visible, $service_email);

if ($stmt->execute()) {
    echo json_encode(['success' => true]);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to update visibility.']);
}

$conn->close();
?>
