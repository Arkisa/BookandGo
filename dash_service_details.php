<?php
include 'db_connect.php';
session_start();

if (!isset($_SESSION['email'])) {
    header('Location: index.php');
    exit();
}

$logged_in_email = $_SESSION['email'];

if (!isset($_GET['email'])) {
    echo "Service provider not specified.";
    exit();
}

$provider_email = $_GET['email'];

// Check if provider exists and is active
$user_query = "SELECT Status FROM users WHERE Email = ?";
$stmt = $conn->prepare($user_query);
$stmt->bind_param("s", $provider_email);
$stmt->execute();
$result = $stmt->get_result();
$user = $result->fetch_assoc();

if (!$user || $user['Status'] !== 'Active') {
    echo "Service provider is not active or does not exist.";
    exit();
}

$service_query = "SELECT service_name, biography, profile_image FROM services WHERE email = ?";
$stmt = $conn->prepare($service_query);
$stmt->bind_param("s", $provider_email);
$stmt->execute();
$service_result = $stmt->get_result();
$service = $service_result->fetch_assoc();

if (!$service) {
    echo "Service details not found.";
    exit();
}

$sort_order = 'ASC';
if (isset($_GET['sort']) && in_array(strtoupper($_GET['sort']), ['ASC', 'DESC'])) {
    $sort_order = strtoupper($_GET['sort']);
}

$prices_query = "SELECT title, price, description, duration FROM prices WHERE email = ? ORDER BY price $sort_order";
$stmt = $conn->prepare($prices_query);
$stmt->bind_param("s", $provider_email);
$stmt->execute();
$prices_result = $stmt->get_result();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Service Details - <?= htmlspecialchars($service['service_name']) ?></title>
    <link rel="stylesheet" href="dash_customer.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/flatpickr/dist/flatpickr.min.css">
    <style>
        /* Reset and base */
        * {
            box-sizing: border-box;
        }
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 0;
            background-color: #f9f9f9;
            color: #333;
        }
        a {
            text-decoration: none;
            color: #3498db;
        }
        a:hover {
            text-decoration: underline;
        }

        /* Container */
        .container {
            max-width: 900px;
            margin: 30px auto;
            padding: 0 15px;
            background: #fff;
            border-radius: 8px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
        }

        /* Service background */
        .service-bg {
            width: 100%;
            height: 250px;
            background: url('<?= htmlspecialchars($service['profile_image'] ?: "default.jpg") ?>') no-repeat center center;
            background-size: cover;
            border-radius: 8px 8px 0 0;
            box-shadow: inset 0 0 50px rgba(0,0,0,0.3);
            margin-bottom: 20px;
        }

        /* Heading */
        h2 {
            font-size: 2rem;
            margin-bottom: 10px;
            color: #2c3e50;
            text-align: center;
        }

        /* Biography */
        p {
            font-size: 1rem;
            line-height: 1.6;
            color: #555;
            white-space: pre-line;
            margin-bottom: 25px;
            text-align: center;
        }

        /* Sort options */
        .sort-options {
            margin-bottom: 20px;
            display: flex;
            justify-content: flex-end;
            align-items: center;
            gap: 10px;
        }
        .sort-options label {
            font-weight: 600;
            font-size: 1rem;
            color: #444;
        }
        .sort-options select {
            padding: 6px 12px;
            font-size: 1rem;
            border: 1px solid #ccc;
            border-radius: 6px;
            cursor: pointer;
            transition: border-color 0.3s ease;
            min-width: 160px;
        }
        .sort-options select:hover,
        .sort-options select:focus {
            border-color: #2980b9;
            outline: none;
            box-shadow: 0 0 5px rgba(41, 128, 185, 0.5);
        }

        /* Prices section */
        .prices {
            padding: 0 10px 20px 10px;
        }
        .prices h3 {
            font-size: 1.5rem;
            margin-bottom: 15px;
            border-bottom: 2px solid #3498db;
            padding-bottom: 5px;
            color: #2980b9;
        }
        .price-item {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            align-items: flex-start;
            padding: 15px 0;
            border-bottom: 1px solid #ddd;
        }
        .price-item:last-child {
            border-bottom: none;
        }
        .price-title {
            font-size: 1.2rem;
            font-weight: 700;
            color: #2c3e50;
            flex: 1 1 60%;
        }
        .price-amount {
            font-size: 1.2rem;
            font-weight: 700;
            color: #27ae60;
            flex: 1 1 30%;
            text-align: right;
        }
        .price-description {
            width: 100%;
            font-size: 0.95rem;
            color: #666;
            margin-top: 6px;
            line-height: 1.4;
        }
        button.book-btn {
            margin-top: 10px;
            padding: 6px 14px;
            font-size: 0.9rem;
            border-radius: 6px;
            background-color: #3498db;
            color: white;
            border: none;
            cursor: pointer;
            transition: background-color 0.3s ease;
        }
        button.book-btn:hover {
            background-color: #1e6f3a;
        }

        /* Back link */
        .back-link {
            display: inline-block;
            margin-top: 25px;
            font-size: 1rem;
            color: #3498db;
            cursor: pointer;
            text-decoration: underline;
            transition: color 0.3s ease;
        }
        .back-link:hover {
            color: #1d5a9b;
        }

        /* Custom modal styles */
        #bookingModal {
            display: none;
            position: fixed;
            z-index: 1050;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            overflow: auto;
            background-color: rgba(0,0,0,0.5);
        }
        #bookingModal .modal-dialog {
            position: relative;
            margin: 10% auto;
            max-width: 500px;
            background: #fff;
            border-radius: 10px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
            padding: 20px;
        }
        #bookingModal .modal-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: none;
            padding-bottom: 0;
        }
        #bookingModal .modal-title {
            font-weight: 700;
            font-size: 1.5rem;
            color: #2c3e50;
        }
        #bookingModal .btn-close {
            background: transparent;
            border: none;
            font-size: 1.5rem;
            opacity: 0.7;
            cursor: pointer;
            transition: opacity 0.3s ease;
        }
        #bookingModal .btn-close:hover {
            opacity: 1;
        }
        #bookingModal .form-label {
            font-weight: 600;
            color: #444;
        }
        #bookingModal .form-control,
        #bookingModal .form-select {
            border-radius: 6px;
            border: 1px solid #ccc;
            padding: 8px 12px;
            font-size: 1rem;
            transition: border-color 0.3s ease;
            width: 100%;
            box-sizing: border-box;
        }
        #bookingModal .form-control:focus,
        #bookingModal .form-select:focus {
            border-color: #2980b9;
            outline: none;
            box-shadow: 0 0 5px rgba(41, 128, 185, 0.5);
        }
        #bookingMessage {
            font-weight: 600;
            font-size: 1rem;
            margin-top: 10px;
            min-height: 24px;
        }
    </style>
</head>
<body>

<div class="profile-image-container container mb-4" style="height: 250px; background: url('<?= htmlspecialchars($service['profile_image'] ?: "default.jpg") ?>') no-repeat center center; background-size: cover; border-radius: 8px;"></div>

<div class="container service-details">
    <h2><?= htmlspecialchars($service['service_name']) ?></h2>
    <p><?= nl2br(htmlspecialchars($service['biography'])) ?></p>

    <div class="sort-options" style="margin-bottom: 20px; display: flex; justify-content: flex-end; align-items: center; gap: 10px;">
        <form method="GET" action="">
            <label for="sort" style="font-weight: 600; font-size: 1rem; color: #444;">Sort by price:</label>
            <select name="sort" id="sort" onchange="this.form.submit()" style="padding: 6px 12px; font-size: 1rem; border: 1px solid #ccc; border-radius: 6px; cursor: pointer; transition: border-color 0.3s ease; min-width: 160px;">
                <option value="ASC" <?= $sort_order === 'ASC' ? 'selected' : '' ?>>Lowest to Highest</option>
                <option value="DESC" <?= $sort_order === 'DESC' ? 'selected' : '' ?>>Highest to Lowest</option>
            </select>
            <input type="hidden" name="email" value="<?= htmlspecialchars($provider_email) ?>">
        </form>
    </div>

    <div class="prices" style="padding: 0 10px 20px 10px;">
        <h3 style="font-size: 1.5rem; margin-bottom: 15px; border-bottom: 2px solid #3498db; padding-bottom: 5px; color: #2980b9;">Services</h3>
        <?php if ($prices_result && $prices_result->num_rows > 0): ?>
            <?php while ($price = $prices_result->fetch_assoc()): ?>
                <div class="price-item" data-duration="<?= htmlspecialchars($price['duration']) ?>" style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; padding: 15px 0; border-bottom: 1px solid #ddd;">
                    <span class="price-title" style="font-size: 1.2rem; font-weight: 700; color: #2c3e50; flex: 1 1 60%;"><?= htmlspecialchars($price['title']) ?></span>
                    <span class="price-amount" style="font-size: 1.2rem; font-weight: 700; color: #27ae60; flex: 1 1 30%; text-align: right;">$<?= number_format($price['price'], 2) ?></span>
                    <div class="price-description" style="width: 100%; font-size: 0.95rem; color: #666; margin-top: 6px; line-height: 1.4;"><?= nl2br(htmlspecialchars($price['description'])) ?></div>
                    <button class="book-btn" data-title="<?= htmlspecialchars($price['title']) ?>" data-duration="<?= htmlspecialchars($price['duration']) ?>" style="margin-top: 10px; padding: 6px 14px; font-size: 0.9rem; border-radius: 6px; background-color: #0d6efd; color: white; border: none; cursor: pointer; transition: background-color 0.3s ease;">Book</button>
                </div>
            <?php endwhile; ?>
        <?php else: ?>
            <p>No prices available for this service.</p>
        <?php endif; ?>
    </div>

    <a href="dash_customer.php" class="back-link" style="margin-bottom: 30px; font-size: 1rem; color: #0d6efd; cursor: pointer; text-decoration: underline; display: inline-block;">&larr; Back to Services</a>
</div>

<!-- Booking Modal -->
<div id="bookingModal" aria-labelledby="bookingModalLabel" aria-hidden="true" role="dialog" aria-modal="true">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="bookingModalLabel">Book Service</h5>
                <button type="button" class="btn-close" id="closeModal" aria-label="Close">&times;</button>
            </div>
            <div class="modal-body">
                <form id="bookingForm">
                    <div class="mb-3">
                        <label for="bookingDate" class="form-label">Select Date:</label>
                        <input type="text" id="bookingDate" name="bookingDate" required class="form-control" style="width: 100%; box-sizing: border-box; border-radius: 6px; border: 1px solid #ccc; padding: 8px 12px; font-size: 1rem; transition: border-color 0.3s ease;">
                    </div>
                    <div class="mb-3">
                        <label for="startTime" class="form-label">Select Time:</label>
                        <select id="startTime" name="startTime" required class="form-select" style="width: 100%; box-sizing: border-box; border-radius: 6px; border: 1px solid #ccc; padding: 8px 12px; font-size: 1rem; transition: border-color 0.3s ease;">
                            <option value="">--Select Time--</option>
                            <option value="08:00:00">08:00 AM</option>
                            <option value="09:00:00">09:00 AM</option>
                            <option value="10:00:00">10:00 AM</option>
                            <option value="11:00:00">11:00 AM</option>
                            <option value="12:00:00">12:00 PM</option>
                            <option value="13:00:00">01:00 PM</option>
                            <option value="14:00:00">02:00 PM</option>
                            <option value="15:00:00">03:00 PM</option>
                            <option value="16:00:00">04:00 PM</option>
                            <option value="17:00:00">05:00 PM</option>
                        </select>
                    </div>
                    <input type="hidden" id="serviceTitle" name="serviceTitle" value="">
                    <input type="hidden" id="providerEmail" name="providerEmail" value="<?= htmlspecialchars($provider_email) ?>">
                    <input type="hidden" id="serviceDuration" name="serviceDuration" value="">
                    <button type="submit" style="background-color: #3498db; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-size: 1rem;">Confirm Booking</button>
                </form>
                <div id="bookingMessage" style="font-weight: 600; font-size: 1rem; margin-top: 10px; min-height: 24px;"></div>
            </div>
        </div>
    </div>
</div>

<script src="https://cdn.jsdelivr.net/npm/flatpickr"></script>
<script>
document.addEventListener('DOMContentLoaded', function() {
    const bookingModalEl = document.getElementById('bookingModal');
    const closeModalBtn = document.getElementById('closeModal');
    const bookingForm = document.getElementById('bookingForm');
    const bookingDateInput = document.getElementById('bookingDate');
    const startTimeSelect = document.getElementById('startTime');
    const bookingMessage = document.getElementById('bookingMessage');
    const serviceTitleInput = document.getElementById('serviceTitle');
    const providerEmailInput = document.getElementById('providerEmail');
    const serviceDurationInput = document.getElementById('serviceDuration');

    // Initialize flatpickr
    let bookedDates = [];
    let fp = flatpickr(bookingDateInput, {
        altInput: true,
        altFormat: "F j, Y",
        dateFormat: "Y-m-d",
        disable: [],
        minDate: "today"
    });

    // Function to fetch booked dates and disable them
    function fetchBookedDates() {
        if (!bookingDateInput.value) return;
        fetch('dash_serviceprovider_get_booked_slots.php?provider_email=<?= urlencode($provider_email) ?>&booking_date=' + bookingDateInput.value)
            .then(response => response.json())
            .then(data => {
                bookedDates = data.booked_dates || [];
                fp.set('disable', bookedDates);
                updateBlockedTimes(data.booked_times || []);
            });
    }

    // Update blocked times when date changes
    bookingDateInput.addEventListener('change', () => {
        fetchBookedDates();
    });

    // Function to update blocked time options based on booked times and durations
    function updateBlockedTimes(bookedTimes) {
        const startOptions = startTimeSelect.options;
        // Enable all options first
        for (let i = 0; i < startOptions.length; i++) {
            startOptions[i].disabled = false;
            startOptions[i].style.color = '';
        }

        // Convert time string "HH:MM:SS" to minutes from midnight
        function timeToMinutes(t) {
            const parts = t.split(':');
            return parseInt(parts[0]) * 60 + parseInt(parts[1]);
        }

        bookedTimes.forEach(({ start_time, end_time }) => {
            const bookedStart = timeToMinutes(start_time);
            const bookedEnd = timeToMinutes(end_time);

            for (let i = 0; i < startOptions.length; i++) {
                const option = startOptions[i];
                if (!option.value) continue; // skip placeholder
                const optionMinutes = timeToMinutes(option.value);

                if ((optionMinutes >= bookedStart && optionMinutes < bookedEnd) ||
                    (optionMinutes < bookedStart && (optionMinutes + 60) > bookedStart)) {
                    option.disabled = true;
                    option.title = "This time slot is already booked or overlaps with an existing booking";
                    option.style.color = '#999';
                }
            }
        });
    }

    // Add Book buttons dynamically below each price item
    document.querySelectorAll('button.book-btn').forEach(function(button) {
        button.addEventListener('click', function() {
            serviceTitleInput.value = this.getAttribute('data-title');
            serviceDurationInput.value = this.getAttribute('data-duration');
            bookingMessage.textContent = '';
            bookingForm.reset();
            bookingModalEl.style.display = 'block';
        });
    });

    // Close modal when clicking close button
    closeModalBtn.addEventListener('click', function() {
        bookingModalEl.style.display = 'none';
    });

    // Close modal when clicking outside the modal content
    window.addEventListener('click', function(event) {
        if (event.target === bookingModalEl) {
            bookingModalEl.style.display = 'none';
        }
    });

    // Handle booking form submission
    bookingForm.addEventListener('submit', function(e) {
        e.preventDefault();

        if (!bookingDateInput.value) {
            bookingMessage.style.color = 'red';
            bookingMessage.textContent = 'You must pick a date';
            return;
        }

        bookingMessage.style.color = 'black';
        bookingMessage.textContent = 'Processing...';

        const formData = new FormData(bookingForm);

        fetch('dash_customer_submitbooking.php', {
            method: 'POST',
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                bookingMessage.style.color = 'green';
                bookingMessage.textContent = data.message || 'Booking confirmed!';
                fetchBookedDates(); // Refresh booked dates and times
                setTimeout(() => {
                    bookingModalEl.style.display = 'none';
                }, 1500);
            } else {
                bookingMessage.style.color = 'red';
                bookingMessage.textContent = data.message || 'Booking failed.';
            }
        })
        .catch(() => {
            bookingMessage.style.color = 'red';
            bookingMessage.textContent = 'An error occurred.';
        });
    });
});
</script>

</body>

<?php include 'footer.php'; ?>
</html>
?>
