
const sendResponse = (res, status, data, message = 'Success') => {
    res.status(status).json({
        success: true,
        message,
        data,
    });
};

module.exports = { sendResponse };