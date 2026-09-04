<?php

session_start();
include 'db_connect.php';

if (!isset($_SESSION['email'])) {
    header('Location: index.php');
    exit();
}

$user_email = $_SESSION['email'];
$user_query = "SELECT Status, Role, Firstname FROM users WHERE Email = ?";
$stmt = $conn->prepare($user_query);
$stmt->bind_param("s", $user_email);
$stmt->execute();
$result = $stmt->get_result();
$user = $result->fetch_assoc();

if (!$user || $user['Status'] !== 'Active' || $user['Role'] !== 'Admin') {
    header('Location: access_denied.php');
    exit();
}

$admin_first_name = $user['Firstname'] ?? '';

?>

<!DOCTYPE html>
<html lang="en">
<?php include 'head_admin.php'; ?>
<body>
  
  <form>
    <hr class="divider">

    <div class="stats-container">
      <div class="stat-box">
        <h3>Users</h3>
        <p>
          <?php
            include_once('db_connect.php');
            
            $user_count_query = "SELECT COUNT(*) AS total FROM users WHERE Status = 'Active'";
            $user_count_result = $conn->query($user_count_query);

            if ($user_count_result && $row = $user_count_result->fetch_assoc()) {
              echo $row['total'] . " Active Users";
            } else {
              echo "0 Active Users";
            }
          ?>
        </p>
      </div>

      <div class="stat-box">
        <h3>Inactive Users</h3>
        <p>
          <?php
            $inactive_count_query = "SELECT COUNT(*) AS total FROM users WHERE Status != 'Active'";
            $inactive_count_result = $conn->query($inactive_count_query);

            if ($inactive_count_result && $row = $inactive_count_result->fetch_assoc()) {
              echo $row['total'] . " Inactive";
            } else {
              echo "0 Inactive";
            }
          ?>
        </p>
      </div>

      <div class="stat-box">
        <h3>Active Services</h3>
        <p>
          <?php
            $visible_count_query = "SELECT COUNT(*) AS total FROM services WHERE visible = 1";
            $visible_count_result = $conn->query($visible_count_query);

            if ($visible_count_result && $row = $visible_count_result->fetch_assoc()) {
              echo $row['total'] . " Visible";
            } else {
              echo "0 Visible";
            }
          ?>
        </p>
      </div>

      <div class="stat-box">
        <h3>Hidden Services</h3>
        <p>
          <?php
            $hidden_count_query = "SELECT COUNT(*) AS total FROM services WHERE visible = 0";
            $hidden_count_result = $conn->query($hidden_count_query);

            if ($hidden_count_result && $row = $hidden_count_result->fetch_assoc()) {
              echo $row['total'] . " Hidden";
            } else {
              echo "0 Hidden";
            }
          ?>
        </p>
      </div>
    </div>

    <h3 class="user-list-title">User List</h3>

  <table id="userTable">
      <thead>
        <tr>
          <th onclick="sortTable(0, 'userTable')">Firstname</th>
          <th onclick="sortTable(1, 'userTable')">Lastname</th>
          <th onclick="sortTable(2, 'userTable')">Email</th>
          <th onclick="sortTable(3, 'userTable')">Age</th>
          <th onclick="sortTable(4, 'userTable')">Role</th>
          <th onclick="sortTable(5, 'userTable')">Status</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        <?php
          include_once('db_connect.php');

          $query = "SELECT * FROM users WHERE Role != 'Admin' ORDER BY Firstname";
          $result = $conn->query($query);

          if ($result && $result->num_rows > 0) {
              while($row = $result->fetch_assoc()){
                  echo "<tr>";
                  echo "<td>" . htmlspecialchars($row['Firstname']) . "</td>";
                  echo "<td>" . htmlspecialchars($row['Lastname']) . "</td>";
                  echo "<td>" . htmlspecialchars($row['Email']) . "</td>";
                  echo "<td>" . htmlspecialchars($row['Age']) . "</td>";
                  echo "<td>" . htmlspecialchars($row['Role']) . "</td>";
                  echo "<td>" . htmlspecialchars($row['Status']) . "</td>";
                  echo "<td>";
                  echo "<button type='button' onclick=\"updateStatus('" . $row['Email'] . "', 'activate')\">Activate</button> ";
                  echo "<button type='button' onclick=\"updateStatus('" . $row['Email'] . "', 'deactivate')\">Deactivate</button>";
                  echo "</td>";
                  echo "</tr>";
              }
          } else {
              echo "<tr><td colspan='7' class='no-users'>No users found.</td></tr>";
          }
        ?>
      </tbody>
    </table>

    <h3 class="user-list-title">Services List</h3>

  <table id="serviceTable">
      <thead>
        <tr>
          <th onclick="sortTable(0, 'serviceTable')">Service Name</th>
          <th onclick="sortTable(1, 'serviceTable')">Email</th>
          <th onclick="sortTable(2, 'serviceTable')">Biography</th>
          <th onclick="sortTable(3, 'serviceTable')">Visible</th>
        </tr>
      </thead>
      <tbody>
        <?php
          $services_query = "SELECT service_name, email, biography, visible FROM services ORDER BY service_name";
          $services_result = $conn->query($services_query);

          if ($services_result && $services_result->num_rows > 0) {
              while($service = $services_result->fetch_assoc()){
                  echo "<tr>";
                  echo "<td>" . htmlspecialchars($service['service_name']) . "</td>";
                  echo "<td>" . htmlspecialchars($service['email']) . "</td>";
                  echo "<td>" . htmlspecialchars($service['biography']) . "</td>";
                  echo "<td>" . ($service['visible'] ? 'Yes' : 'No') . "</td>";
                  echo "</tr>";
              }
          } else {
              echo "<tr><td colspan='4' class='no-users'>No services found.</td></tr>";
          }
        ?>
      </tbody>
    </table>
  </form>

  <?php include 'footer.php'; ?>

  <script>
    function logout() {
      sessionStorage.clear();
      localStorage.clear();
      window.location.href = "index.php"; 
    }

    function updateStatus(userId, action) {
      fetch('update_status.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `user_id=${userId}&action=${action}`
      })
      .then(res => res.text())
      .then(data => {
        alert(data);
        location.reload();
      })
      .catch(err => {
        alert("Failed to update status.");
        console.error(err);
      });
    }
  </script>

<script>
function sortTable(columnIndex, tableId) {
  var table, rows, switching, i, x, y, shouldSwitch, dir, switchcount = 0;
  table = document.getElementById(tableId);
  switching = true;
  dir = "asc"; 
  while (switching) {
    switching = false;
    rows = table.rows;
    for (i = 1; i < (rows.length - 1); i++) {
      shouldSwitch = false;
      x = rows[i].getElementsByTagName("TD")[columnIndex];
      y = rows[i + 1].getElementsByTagName("TD")[columnIndex];
      if (dir == "asc") {
        if (x.innerText.toLowerCase() > y.innerText.toLowerCase()) {
          shouldSwitch = true;
          break;
        }
      } else if (dir == "desc") {
        if (x.innerText.toLowerCase() < y.innerText.toLowerCase()) {
          shouldSwitch = true;
          break;
        }
      }
    }
    if (shouldSwitch) {
      rows[i].parentNode.insertBefore(rows[i + 1], rows[i]);
      switching = true;
      switchcount ++;      
    } else {
      if (switchcount == 0 && dir == "asc") {
        dir = "desc";
        switching = true;
      }
    }
  }
}
</script>
</body>
</html>
