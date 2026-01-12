module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("Payments", "lastCheckedAt", {
      type: Sequelize.DATE,
      allowNull: true
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("Payments", "lastCheckedAt");
  }
};
