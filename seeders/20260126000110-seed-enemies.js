'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();
    await queryInterface.bulkInsert(
      'enemies',
      [
        {
          id: Sequelize.literal('UUID()'),
          name: 'Ice Golem',
          type: 'golem',
          damage: 15,
          health: 60,
          speed: 2,
          metadata: JSON.stringify({ points: 40 }),
          createdAt: now,
          updatedAt: now,
        },
        {
          id: Sequelize.literal('UUID()'),
          name: 'Snow Sprite',
          type: 'sprite',
          damage: 8,
          health: 30,
          speed: 4,
          metadata: JSON.stringify({ points: 25 }),
          createdAt: now,
          updatedAt: now,
        },
        {
          id: Sequelize.literal('UUID()'),
          name: 'Polar Bear',
          type: 'beast',
          damage: 20,
          health: 80,
          speed: 3,
          metadata: JSON.stringify({ points: 60 }),
          createdAt: now,
          updatedAt: now,
        },
      ],
      {},
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('enemies', null, {});
  },
};
