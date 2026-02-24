'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();
    await queryInterface.bulkInsert(
      'player_controls',
      [
        {
          id: Sequelize.literal('UUID()'),
          action: 'move_left',
          input: 'ArrowLeft',
          description: 'Move left',
          isDefault: true,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: Sequelize.literal('UUID()'),
          action: 'move_right',
          input: 'ArrowRight',
          description: 'Move right',
          isDefault: true,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: Sequelize.literal('UUID()'),
          action: 'move_straight',
          input: 'ArrowUp',
          description: 'Move straight',
          isDefault: true,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: Sequelize.literal('UUID()'),
          action: 'jump',
          input: 'Space',
          description: 'Jump',
          isDefault: true,
          createdAt: now,
          updatedAt: now,
        },
      ],
      {},
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('player_controls', null, {});
  },
};
