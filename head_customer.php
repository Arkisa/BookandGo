<head>
    <meta charset="UTF-8">
    <title>Customer Dashboard</title>
<link rel="stylesheet" href="dash_customer.css?v=1">
</head>
<body>
<div class="header" style="position: relative; padding-top: 20px; padding-bottom: 20px;">
    <h2 style="position: absolute; left: 50%; transform: translateX(-50%); margin: 0;">Book and Go</h2>
    <button onclick="logout()" style="position: absolute; right: 20px; top: 15px;">Logout</button>
</div>
<script>
function logout() {
    sessionStorage.clear();
    localStorage.clear();
    window.location.href = "index.php";
}
</script>
