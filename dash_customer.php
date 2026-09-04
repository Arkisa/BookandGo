<?php
session_start();
include 'db_connect.php';

if (!isset($_SESSION['email'])) {
    header('Location: index.php');
    exit();
}

$user_email = $_SESSION['email'];
$user_query = "SELECT Status, Role FROM users WHERE Email = ?";
$stmt = $conn->prepare($user_query);
$stmt->bind_param("s", $user_email);
$stmt->execute();
$result = $stmt->get_result();
$user = $result->fetch_assoc();

if (!$user || $user['Status'] !== 'Active' || $user['Role'] !== 'Customer') {
    header('Location: access_denied.php');
    exit();
}

// Fetch services data
$services_query = "SELECT email, service_name, biography, profile_image FROM services WHERE visible = 1 ORDER BY service_name";
$services_result = $conn->query($services_query);

?>

<?php include 'head_customer.php'; ?>

<style>
.service-cards-container {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 20px;
    padding: 20px 0;
    max-width: 900px;
    margin: 0 auto;
    border-radius: 8px;
    padding-top: 30px;
    padding-bottom: 30px;
}

.service-card {
    width: 280px;
    border: 1px solid #ddd;
    border-radius: 12px;
    overflow: hidden;
    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    background-color: #fff;
    display: flex;
    flex-direction: column;
    transition: transform 0.3s ease, box-shadow 0.3s ease;
    cursor: pointer;
    position: relative;
}

.service-card:hover {
    transform: translateY(-8px);
    box-shadow: 0 12px 24px rgba(0,0,0,0.2);
}

.service-card img {
    width: 100%;
    height: 180px;
    object-fit: cover;
    border-bottom: 1px solid #eee;
    border-radius: 12px 12px 0 0;
}

.service-card-content {
    padding: 15px 20px;
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    text-align: center;
}

.service-card h3 {
    margin: 0 0 10px 0;
    font-size: 1.3em;
    color: #2c3e50;
}

.service-location {
    color: #666;
    font-size: 0.95em;
    margin-bottom: 10px;
    min-height: 48px;
}

.favorite-icon {
    position: absolute;
    top: 12px;
    right: 12px;
    background: white;
    border-radius: 50%;
    padding: 8px;
    cursor: pointer;
    box-shadow: 0 0 8px rgba(0,0,0,0.15);
    transition: background-color 0.3s ease;
    z-index: 10;
}

.favorite-icon:hover {
    background: #f0f0f0;
}

.card-header {
    position: relative;
}

/* New styles for search bar and results */
#search-container {
    max-width: 600px;
    margin: 20px auto;
}

#search-input {
    width: 100%;
    padding: 10px;
    font-size: 16px;
    box-sizing: border-box;
    border: 1px solid #ccc;
    border-radius: 4px;
}

#results {
    margin-top: 10px;
    border: 1px solid #ccc;
    border-radius: 4px;
    max-height: 400px;
    overflow-y: auto;
}

.result-item {
    display: flex;
    align-items: center;
    padding: 10px;
    border-bottom: 1px solid #eee;
    cursor: pointer;
}

.result-item:last-child {
    border-bottom: none;
}

.result-item:hover {
    background-color: #f0f0f0;
}

.profile-image {
    width: 50px;
    height: 50px;
    border-radius: 50%;
    object-fit: cover;
    margin-right: 15px;
}

.service-info {
    flex: 1;
}

.service-name {
    font-weight: bold;
    font-size: 18px;
    margin-bottom: 5px;
}

.biography {
    font-size: 14px;
    color: #555;
    margin-bottom: 3px;
}

.email {
    font-size: 13px;
    color: #888;
}

</style>

<div id="search-container" style="position: relative;">
    <input type="text" id="search-input" placeholder="Search services..." autocomplete="off" />
    <div id="results"></div>
</div>

<div class="container service-cards-container" id="services-container">
    <?php if ($services_result && $services_result->num_rows > 0): ?>
        <?php while ($service = $services_result->fetch_assoc()): ?>
            <div class="service-card" tabindex="0">
                <a href="dash_service_details.php?email=<?= urlencode($service['email']) ?>" style="text-decoration: none; color: inherit;">
                    <div class="card-header">
                        <img src="<?= htmlspecialchars($service['profile_image'] ?: 'default.jpg') ?>" alt="<?= htmlspecialchars($service['service_name']) ?>">
                    </div>
                    <div class="service-card-content">
                        <h3><?= htmlspecialchars($service['service_name']) ?></h3>
                        <div class="service-location"><?= htmlspecialchars($service['biography']) ?></div>
                    </div>
                </a>
            </div>
        <?php endwhile; ?>
    <?php else: ?>
        <p>No services found.</p>
    <?php endif; ?>
</div>

<script>
    const searchInput = document.getElementById('search-input');
    const servicesContainer = document.getElementById('services-container');
    const serviceCards = Array.from(document.querySelectorAll('.service-card'));
    let debounceTimeout = null;

    searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimeout);
        const query = searchInput.value.trim().toLowerCase();

        debounceTimeout = setTimeout(() => {
            if (query.length === 0) {
                // Show all service cards
                serviceCards.forEach(card => {
                    card.style.display = 'flex';
                });
                return;
            }

            // Filter service cards based on name or biography
            serviceCards.forEach(card => {
                const name = card.querySelector('h3').textContent.toLowerCase();
                const bio = card.querySelector('.service-location').textContent.toLowerCase();
                if (name.includes(query) || bio.includes(query)) {
                    card.style.display = 'flex';
                } else {
                    card.style.display = 'none';
                }
            });
        }, 300); // debounce delay
    });
</script>

<?php include 'footer.php'; ?>

</body>
</html>
