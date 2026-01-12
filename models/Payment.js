const { DataTypes } = require("sequelize");
const sequelize = require("../config/postgres");

const Payment = sequelize.define("Payment", {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4
    },
    orderId: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false,
        validate: {
            notEmpty: true
        }
    },
    lyraUuid: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false
    },
    amountPaise: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            min: 1
        }
    },
    paidPaise: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    status: {
        type: DataTypes.STRING,
        defaultValue: "CREATED",
        validate: {
            isIn: [["CREATED", "DUE", "PAID", "DROPPED", "EXPIRED"]]
        }
    },
    paymentLink: DataTypes.TEXT,
    upiStatus: DataTypes.STRING,
    bankRef: DataTypes.STRING,
    upiMode: DataTypes.STRING,
    testMode: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    lastCheckedAt: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    timestamps: true,
    indexes: [
        { fields: ['orderId'] },
        { fields: ['lyraUuid'] },
        { fields: ['status'] },
        { fields: ['lastCheckedAt'] }
    ]
});

module.exports = Payment;