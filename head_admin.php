<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Admin Dashboard</title>
  <link rel="stylesheet" href="style.css">
  <link rel="stylesheet" href="dash_admin.css">
</head>
<body>
<div class="header">
    <h2>Welcome, <?php echo htmlspecialchars($admin_first_name ?? 'Admin'); ?>!</h2>
    <button type="button" onclick="logout()">Logout</button>
</div>
