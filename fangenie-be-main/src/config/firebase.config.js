const admin = require('firebase-admin');

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert({
    // projectId: "fangenie-96462",
    // clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY,
    type: "service_account",
    project_id: "fangenie-96462",
    private_key_id: "43af0b3024185f063d312e9bbedf9a128c696dce",
    private_key: "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQCms4D9AGExt6Tx\n4sNQ5TV5ghi9CB/HKKSuK7YNiygIg6VhZXZ0OfBJjEbNlMOibpPhtLvUPFoVeYRw\n8rXsYkNF4mtfRz2Dl5BRbKKZLBeS8rZdi0c1BMO+tr9vKtdJb1S0OG7PdguP7oWU\nP3hOe6ZTQyBTHG73VgOdoBnNdoi/lef2siinylqO0GqEGS4mkNU3Wh7m9qA58YmF\nImtcC49qmOvrkO4eA3e9VpPjOoRZrTOx+BdM+WfKoz/FX+f/Txx6rTw/bgVuZ82y\n2PvkrUDJUiccPOKqB30x7SY6IIYaSXBMV/3PywQbIl3wY2QaiuoWIujbmlK6wIZv\ntsAXtON3AgMBAAECggEAAerIxHm0V6Yh7P0FIje7zjQIHpoEN4rVngH3SLkwrCxl\nAs8JnJuTK/b2urC6/guHtg3mJrIzY2s8cf1KL1F2YZlEtkAZyoFVnqiBR2hIGx+h\nQXrARmSE72GnQPS9EuVtxw03fp/mar2jZqMpbVZwGr87LqMbxmQ3i9QGbldhijmy\nP3ZB5/UELFefu1IC+4U/3UCMj0sOSaT+/S9ti/7cSS+frLqAqwy02Gvg83CmVqA8\n1pOxxs2YOe0zLY92L1AYJC9RO7BYkxg5SinxXVZFDSSCW/GVBGp7gELKHmZ7i4FI\nDVTiAnA481dsQ2aS0QRtq3o0XwBpAjSwPDepIy/o0QKBgQDiUzUlcWptTx6NX6GS\nxOzASaalBHL5EvO6WqujpIhjtb1DIj5SzIwZH45YWe5YzIlx9KQXPYCAkWOX6p6C\nn5R9Hg3MLFLwD4ICkoN9qi8mbEKi9jts1hmp0K8l6iFS48pS8+mtKOXePWaAtSxq\nv+lLl1eaBrrMRXtgujcUwph0pwKBgQC8jvif9aDb6Ae0RD6T1ICXuurwLFm+5O79\nIL54kZHzv8H+maR3IH8MLAXJte2mlWbIj82LqRv2gEMeX+NHSfbKm3k4XmGKeIrW\npRhYVFzjb8oFikI2WLOI4NIiAo3xW4Kgr8dtYThvjNYeO9j8JHDQjxKNOXxxkE7Q\nSHhQY81ksQKBgQDE4MEQq1J7eCIJtTDmbevNccRHNFGXngbrC0jX9561rjjPl5BD\nkrAkgrDe5oxSLss5mCjOFrAcJ11Nn8j3tD4FgQlbnQsgzTy5ZB6CSHLvp6ln/W7A\nRJbahDB4eO04H/O2qXuTKEqeQydRu0jCK+OT4DlSQZxpad/jytlzc7wPbQKBgF0j\ncgPxXIfDUSrmGtMCwJIyLiJ8hcgZZUN7jRoZLbLtIXIVinudfaQRirpcNwt1+NNQ\n1QMLgVh9eqniS23HRzRFH9eMJzoy2MG1wxS+dzOQ4IVkCdi2b9hI1QMfp+V0gk3F\nBgktYKcZNhqxDTle9qrOQSepIaMm2QdhBK0Q3z/BAoGATqk7wQ9OVqtX8uPbuuHX\npEgc8I0zeqC+pFI5qVuIqP9p1HiPKBcLsL+ye8qPloYyVlSGbKyqvugjXGKDgqx5\nGh0F1/uehcGARAnJ/Es9HgWMRP4vw3mfxBMDwLxPndRZg3K1mqC4j92KJrec0lUW\nPV5Y35WpVM4AZitkvaGBgOI=\n-----END PRIVATE KEY-----\n",
    client_email: "firebase-adminsdk-fbsvc@fangenie-96462.iam.gserviceaccount.com",
    client_id: "104761988301412677660",
    auth_uri: "https://accounts.google.com/o/oauth2/auth",
    token_uri: "https://oauth2.googleapis.com/token",
    auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
    client_x509_cert_url: "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40fangenie-96462.iam.gserviceaccount.com",
    universe_domain: "googleapis.com"
  })
});

// Export the admin instance
module.exports = admin; 