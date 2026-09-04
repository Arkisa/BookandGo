<?php
session_start();
include 'db_connect.php';


if (!isset($_SESSION['email'])) {
    header('Location: index.php');
    exit();
}

$user_email = $_SESSION['email'];

// Check user role
$sql_role = "SELECT Role FROM users WHERE Email = ?";
$stmt_role = $conn->prepare($sql_role);
$stmt_role->bind_param("s", $user_email);
$stmt_role->execute();
$result_role = $stmt_role->get_result();
if ($row = $result_role->fetch_assoc()) {
    $role = $row['Role'];
    if ($role !== 'Service Provider') {
        // Redirect unauthorized users
        header('Location: access_denied.php');
        exit();
    }
} else {
    // User not found, redirect to login
    header('Location: index.php');
    exit();
}

// Fetch service visibility status
$sql_visibility = "SELECT visible FROM services WHERE email = ?";
$stmt_vis = $conn->prepare($sql_visibility);
$stmt_vis->bind_param("s", $user_email);
$stmt_vis->execute();
$result_vis = $stmt_vis->get_result();
$service_visibility = 0;
if ($row = $result_vis->fetch_assoc()) {
    $service_visibility = (int)$row['visible'];
}

include 'db_connect.php';


if (!isset($_SESSION['email'])) {
    header('Location: index.php');
    exit();
}

$user_email = $_SESSION['email'];

// Check user role
$sql_role = "SELECT Role FROM users WHERE Email = ?";
$stmt_role = $conn->prepare($sql_role);
$stmt_role->bind_param("s", $user_email);
$stmt_role->execute();
$result_role = $stmt_role->get_result();
if ($row = $result_role->fetch_assoc()) {
    $role = $row['Role'];
    if ($role !== 'Service Provider') {
        // Redirect unauthorized users
        header('Location: access_denied.php');
        exit();
    }
} else {
    // User not found, redirect to login
    header('Location: index.php');
    exit();
}

// Fetch service visibility status
$sql_visibility = "SELECT visible FROM services WHERE email = ?";
$stmt_vis = $conn->prepare($sql_visibility);
$stmt_vis->bind_param("s", $user_email);
$stmt_vis->execute();
$result_vis = $stmt_vis->get_result();
$service_visibility = 0;
if ($row = $result_vis->fetch_assoc()) {
    $service_visibility = (int)$row['visible'];
}

// Fetch bookings for this provider with customer first and last name from bookings table
$sql = "SELECT booking_date, booking_time, service_title, customer_firstname, customer_lastname, duration 
        FROM bookings 
        WHERE provider_email = ? 
        ORDER BY booking_date, booking_time";
$stmt = $conn->prepare($sql);
$stmt->bind_param("s", $user_email);
$stmt->execute();
$result = $stmt->get_result();

$bookings = [];
while ($row = $result->fetch_assoc()) {
    $bookings[] = $row;
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>My Bookings Calendar</title>
    <?php include_once 'calendar.html' ?>
</head>
<body>
    <?php include_once 'head_serviceprovider.php' ?>

    

    <div id='calendar'></div>

    <script>
        document.addEventListener('DOMContentLoaded', function() {
            var calendarEl = document.getElementById('calendar');
            var visibilityToggle = document.getElementById('visibilityToggle');

            var bookings = <?php echo json_encode($bookings); ?>;
            var serviceVisible = <?= $service_visibility ?>;

            // Map bookings to FullCalendar event objects
            var events = bookings.map(function(booking) {
                var startDateTime = booking.booking_date + 'T' + booking.booking_time;
                var title = booking.customer_firstname + ' ' + booking.customer_lastname + ' - ' + booking.service_title;
                return {
                    title: title,
                    start: startDateTime,
                    allDay: false
                };
            });

            var calendar = new FullCalendar.Calendar(calendarEl, {
                initialView: 'dayGridMonth',
                headerToolbar: {
                    left: 'prev,next today',
                    center: 'title',
                    right: 'dayGridMonth,timeGridWeek,timeGridDay'
                },
                events: serviceVisible ? events : [],
                eventTimeFormat: { // like '3:30 PM'
                    hour: 'numeric',
                    minute: '2-digit',
                    meridiem: 'short'
                }
            });

            calendar.render();

            visibilityToggle.addEventListener('click', function() {
                serviceVisible = !serviceVisible;
                calendar.removeAllEvents();
                if (serviceVisible) {
                    events.forEach(function(event) {
                        calendar.addEvent(event);
                    });
                }
                visibilityToggle.textContent = serviceVisible ? 'Hide Service' : 'Show Service';
                visibilityToggle.classList.toggle('hidden', !serviceVisible);

                // Update visibility status via AJAX
                fetch('update_service_visibility.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        email: '<?= htmlspecialchars($user_email) ?>',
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
                        calendar.removeAllEvents();
                        if (serviceVisible) {
                            events.forEach(function(event) {
                                calendar.addEvent(event);
                            });
                        }
                    }
                })
                .catch(() => {
                    alert('Error updating visibility.');
                    // Revert toggle state
                    serviceVisible = !serviceVisible;
                    visibilityToggle.textContent = serviceVisible ? 'Hide Service' : 'Show Service';
                    visibilityToggle.classList.toggle('hidden', !serviceVisible);
                    calendar.removeAllEvents();
                    if (serviceVisible) {
                        events.forEach(function(event) {
                            calendar.addEvent(event);
                        });
                    }
                });
            });
        });
    </script>
</body>
<?php include 'footer.php'; ?>
</html>

<?php $conn->close(); ?>
