"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Payments", {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: Sequelize.UUIDV4
      },
      orderId: {
        type: Sequelize.STRING,
        unique: true
      },
      lyraUuid: {
        type: Sequelize.STRING,
        unique: true
      },
      amountPaise: {
        type: Sequelize.INTEGER
      },
      paidPaise: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      status: {
        type: Sequelize.STRING,
        defaultValue: "CREATED"
      },
      paymentLink: {
        type: Sequelize.TEXT
      },
      upiStatus: {
        type: Sequelize.STRING
      },
      bankRef: {
        type: Sequelize.STRING
      },
      upiMode: {
        type: Sequelize.STRING
      },
      testMode: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      createdAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn("now")
      },
      updatedAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn("now")
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("Payments");
  }
};
