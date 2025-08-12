import dotenv from 'dotenv';
dotenv.config();

const errorHandler = (err, req, res, next) => {
    const status = err.statusCode || 500;
    console.log(status,'status');
    res.status(status).json({
      success: false,
      message: err.message || 'Internal Server Error',
      stack: process.env.NODE_ENV === 'production' ? '💥' : err.stack
    });
  };
  
  export default errorHandler;
  