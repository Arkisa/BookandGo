<?php
session_start();
include 'db_connect.php';

header('Content-Type: application/json');

if (!isset($_SESSION['email'])) {
    echo json_encode(['success' => false, 'message' => 'User not logged in.']);
    exit();
}

$customer_email = $_SESSION['email'];

// Fetch customer first and last name from users table
$sql_customer = "SELECT FirstName, LastName FROM users WHERE Email = ?";
$stmt_customer = $conn->prepare($sql_customer);
$stmt_customer->bind_param("s", $customer_email);
$stmt_customer->execute();
$result_customer = $stmt_customer->get_result();
if ($row_customer = $result_customer->fetch_assoc()) {
    $customer_firstname = $row_customer['FirstName'];
    $customer_lastname = $row_customer['LastName'];
} else {
    echo json_encode(['success' => false, 'message' => 'Customer details not found.']);
    exit();
}

$provider_email = $_POST['providerEmail'] ?? '';
$service_title = $_POST['serviceTitle'] ?? '';
$booking_date = $_POST['bookingDate'] ?? '';
$start_time = $_POST['startTime'] ?? '';
$service_duration = $_POST['serviceDuration'] ?? '';

if (!$provider_email || !$service_title || !$booking_date || !$start_time || !$service_duration) {
    echo json_encode(['success' => false, 'message' => 'Missing booking information.']);
    exit();
}

$conn->begin_transaction();

try {
    // Convert start_time to timestamp and calculate end_time based on duration
    $requested_start = strtotime($booking_date . ' ' . $start_time);
    $requested_end = $requested_start + ($service_duration * 3600); // duration in hours

    // Lock bookings for this provider and date to prevent concurrent inserts
    $lock_sql = "SELECT booking_time, duration FROM bookings WHERE provider_email = ? AND booking_date = ? FOR UPDATE";
    $stmt_lock = $conn->prepare($lock_sql);
    $stmt_lock->bind_param("ss", $provider_email, $booking_date);
    $stmt_lock->execute();
    $result_lock = $stmt_lock->get_result();

    while ($row = $result_lock->fetch_assoc()) {
        $existing_start = strtotime($booking_date . ' ' . $row['booking_time']);
        $existing_end = $existing_start + ($row['duration'] * 3600);

        // Check for overlap
        if (($requested_start < $existing_end) && ($requested_end > $existing_start)) {
            $conn->rollback();
            echo json_encode(['success' => false, 'message' => 'This time slot has already been booked']);
            exit();
        }
    }

    // Insert booking with duration instead of end_time
    $sql_insert = "INSERT INTO bookings (customer_email, customer_firstname, customer_lastname, provider_email, service_title, booking_date, booking_time, duration) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
    $stmt_insert = $conn->prepare($sql_insert);
    $stmt_insert->bind_param("sssssssi", $customer_email, $customer_firstname, $customer_lastname, $provider_email, $service_title, $booking_date, $start_time, $service_duration);

    if (!$stmt_insert->execute()) {
        $conn->rollback();
        echo json_encode(['success' => false, 'message' => 'Failed to save booking.']);
        exit();
    }

    $conn->commit();
    echo json_encode(['success' => true, 'message' => 'Booking confirmed!']);
} catch (Exception $e) {
    $conn->rollback();
    echo json_encode(['success' => false, 'message' => 'An error occurred: ' . $e->getMessage()]);
}

$conn->close();
?>
