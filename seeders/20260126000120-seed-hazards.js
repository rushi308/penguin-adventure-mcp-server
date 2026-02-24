'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();
    await queryInterface.bulkInsert(
      'hazards',
      [
        {
          id: Sequelize.literal('UUID()'),
          name: 'Slippery Surface',
          type: 'ice',
          damage: 5,
          description: 'Loss of control on slick ice.',
          metadata: JSON.stringify({ pointsPenalty: 10 }),
          createdAt: now,
          updatedAt: now,
        },
        {
          id: Sequelize.literal('UUID()'),
          name: 'Ice Spikes',
          type: 'spikes',
          damage: 20,
          description: 'Sharp spikes that deal heavy damage.',
          metadata: JSON.stringify({ pointsPenalty: 25 }),
          createdAt: now,
          updatedAt: now,
        },
        {
          id: Sequelize.literal('UUID()'),
          name: 'Falling Icicles',
          type: 'icicles',
          damage: 12,
          description: 'Icicles drop from above unexpectedly.',
          metadata: JSON.stringify({ pointsPenalty: 15 }),
          createdAt: now,
          updatedAt: now,
        },
        {
          id: Sequelize.literal('UUID()'),
          name: 'Moving Platforms',
          type: 'platform',
          damage: 8,
          description: 'Platforms shift and can knock you off.',
          metadata: JSON.stringify({ pointsPenalty: 8 }),
          createdAt: now,
          updatedAt: now,
        },
      ],
      {},
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('hazards', null, {});
  },
};
