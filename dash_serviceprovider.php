<?php
session_start();
include 'db_connect.php';

if (!isset($_SESSION['email'])) {
    header('Location: index.php');
    exit();
}

$provider_email = $_SESSION['email'];
$user_query = "SELECT Status, Role FROM users WHERE Email = ?";
$stmt = $conn->prepare($user_query);
$stmt->bind_param("s", $provider_email);
$stmt->execute();
$result = $stmt->get_result();
$user = $result->fetch_assoc();

if (!$user || $user['Status'] !== 'Active' || $user['Role'] !== 'Service Provider') {
    header('Location: access_denied.php');
    exit();
}

// Fetch current service provider info from SERVICES table
$query = "SELECT * FROM services WHERE email = ?";
$stmt = $conn->prepare($query);
$stmt->bind_param("s", $provider_email);
$stmt->execute();
$result = $stmt->get_result();
$provider = $result->fetch_assoc();

$user_firstname = '';
$sql_user = "SELECT Firstname FROM users WHERE Email = ?";
$stmt_user = $conn->prepare($sql_user);
$stmt_user->bind_param("s", $provider_email);
$stmt_user->execute();
$result_user = $stmt_user->get_result();
if ($result_user && $result_user->num_rows > 0) {
    $user_row = $result_user->fetch_assoc();
    $user_firstname = htmlspecialchars($user_row['Firstname']);
}
 
// Handle profile update
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $service_name = trim($_POST['service_name']);
    $biography = trim($_POST['biography']);

    // Handle file uploads
    $upload_dir = 'uploads/';
    $profile_image_path = $provider['profile_image'] ?? '';

    if (!file_exists($upload_dir)) {
        mkdir($upload_dir, 0755, true);
    }

    if (isset($_FILES['profile_image']) && $_FILES['profile_image']['error'] === UPLOAD_ERR_OK) {
        $tmp_name = $_FILES['profile_image']['tmp_name'];
        $name = basename($_FILES['profile_image']['name']);
        $target_file = $upload_dir . uniqid() . '_' . $name;
        if (move_uploaded_file($tmp_name, $target_file)) {
            $profile_image_path = $target_file;
        }
    }

    $update = "UPDATE services SET service_name=?, biography=?, profile_image=? WHERE email=?";
    $stmt = $conn->prepare($update);
    $stmt->bind_param("ssss", $service_name, $biography, $profile_image_path, $provider_email);
    
    if ($stmt->execute()) {
        echo "<script>alert('Profile updated!'); window.location.href='dash_serviceprovider.php';</script>";
        exit();
    } else {
        echo "<script>alert('Update failed.');</script>";
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Service Provider Dashboard</title>
</head>
<body>
        <?php include_once 'head_serviceprovider.php' ?>

<div id="visibilityToggleContainer" style="max-width: 900px; margin: 20px auto; text-align: center;">
    <button id="visibilityToggle" class="<?= ($provider['visible'] ?? 0) ? '' : 'hidden' ?>" style="cursor: pointer; font-size: 16px; padding: 8px 16px; background-color: #3498db; color: white; border: none; border-radius: 5px;">
        <?= ($provider['visible'] ?? 0) ? 'Hide Service' : 'Show Service' ?>
    </button>
</div>

<div class="form-container">
    <form method="POST" enctype="multipart/form-data">
        <label>Service Name:</label><br>
        <input type="text" name="service_name" value="<?php echo isset($provider['service_name']) ? htmlspecialchars($provider['service_name']) : ''; ?>" required><br>

        <label>Biography:</label><br>
        <textarea name="biography" rows="5" required style="resize: none;"><?php echo isset($provider['biography']) ? htmlspecialchars($provider['biography']) : ''; ?></textarea><br>

        <label>Profile Image (Display Picture):</label><br>
        <input type="file" name="profile_image" accept="image/*"><br>

        <button type="submit" name="update_profile">Update Details</button>
    </form>
</div>

<script>
document.addEventListener('DOMContentLoaded', function() {
    var visibilityToggle = document.getElementById('visibilityToggle');
    var serviceVisible = <?= ($provider['visible'] ?? 0) ?>;

    visibilityToggle.addEventListener('click', function() {
        serviceVisible = !serviceVisible;
        visibilityToggle.textContent = serviceVisible ? 'Hide Service' : 'Show Service';
        visibilityToggle.classList.toggle('hidden', !serviceVisible);

        // Update visibility status via AJAX
        fetch('update_service_visibility.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: '<?= htmlspecialchars($provider_email) ?>',
                visible: serviceVisible ? 1 : 0
            })
        })
        .then(response => response.json())
        .then(data => {
            if (!data.success) {
                alert('Failed to update visibility: ' + (data.message || 'Unknown error'));
                // Revert toggle state
                serviceVisible = !serviceVisible;
                visibilityToggle.textContent = serviceVisible ? 'Hide Service' : 'Show Service';
                visibilityToggle.classList.toggle('hidden', !serviceVisible);
            }
        })
        .catch(() => {
            alert('Error updating visibility.');
            // Revert toggle state
            serviceVisible = !serviceVisible;
            visibilityToggle.textContent = serviceVisible ? 'Hide Service' : 'Show Service';
            visibilityToggle.classList.toggle('hidden', !serviceVisible);
        });
    });
});
</script>

<?php include 'footer.php'; ?>

</body>
</html>
