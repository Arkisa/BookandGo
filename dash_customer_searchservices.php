<?php
include 'db_connect.php';

if (!isset($_GET['q'])) {
    echo json_encode([]);
    exit();
}

$search = trim($_GET['q']);
$search_param = '%' . $search . '%';

$sql = "SELECT service_name, biography, email, profile_image FROM services WHERE service_name LIKE ? OR biography LIKE ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("ss", $search_param, $search_param);
$stmt->execute();
$result = $stmt->get_result();

$services = [];
while ($row = $result->fetch_assoc()) {
    $services[] = [
        'service_name' => $row['service_name'],
        'biography' => $row['biography'],
        'email' => $row['email'],
        'profile_image' => $row['profile_image']
    ];
}

echo json_encode($services);

$conn->close();
?>
