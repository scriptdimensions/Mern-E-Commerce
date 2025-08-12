import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();



export const jwtAuth = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({ 
                success: false, 
                message: "Token expired. Please login again." 
              });
        }

        const token = authHeader.split(' ')[1]; // Extract the token after "Bearer"
        if (!token) {
            return res.status(401).json({ message: 'Invalid token format' });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET); // Ensure JWT_SECRET is defined in .env
        req.user = decoded; // Attach decoded user information to the request
        next(); // Proceed to the next middleware or route handler
    } catch (error) {
        console.error('JWT verification error:', error);
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
};