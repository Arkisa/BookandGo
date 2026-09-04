<?php
<?php
include 'db_connect.php';

if (!isset($_GET['provider_email']) || !isset($_GET['booking_date'])) {
    echo json_encode(['booked_times' => []]);
    exit();
}

$provider_email = $_GET['provider_email'];
$booking_date = $_GET['booking_date'];

// Fetch booked time slots and durations for the provider on the given date
$sql = "SELECT booking_time, duration FROM bookings WHERE provider_email = ? AND booking_date = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("ss", $provider_email, $booking_date);
$stmt->execute();
$result = $stmt->get_result();

$booked_times = [];
while ($row = $result->fetch_assoc()) {
    $start_time = $row['booking_time'];
    $duration = $row['duration'];
    // Calculate end_time based on booking_time + duration
    $start_timestamp = strtotime($booking_date . ' ' . $start_time);
    $end_timestamp = $start_timestamp + ($duration * 3600);
    $end_time = date('H:i:s', $end_timestamp);

    $booked_times[] = [
        'start_time' => $start_time,
        'end_time' => $end_time
    ];
}

echo json_encode(['booked_times' => $booked_times]);
$conn->close();
?>
