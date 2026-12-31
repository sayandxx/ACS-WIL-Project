const app = require('./app');
const { getSecret } = require('./middleware/auth');

// Stop now with a clear message if the live server has no proper JWT_SECRET,
// rather than starting up and failing on every login
getSecret();

// Start the server
const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
