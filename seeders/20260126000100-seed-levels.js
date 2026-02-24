'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();
    await queryInterface.bulkInsert(
      'levels',
      [
        {
          id: Sequelize.literal('UUID()'),
          name: 'Ice Cavern',
          order: 1,
          theme: 'Ice Cavern',
          description: 'Cracked ice bridges and glowing caves.',
          metadata: JSON.stringify({ points: 150, checkpoints: 2 }),
          createdAt: now,
          updatedAt: now,
        },
        {
          id: Sequelize.literal('UUID()'),
          name: 'Frozen Waterfall',
          order: 2,
          theme: 'Frozen Waterfall',
          description: 'Slippery ledges with cascading ice.',
          metadata: JSON.stringify({ points: 200, checkpoints: 2 }),
          createdAt: now,
          updatedAt: now,
        },
        {
          id: Sequelize.literal('UUID()'),
          name: 'Blizzard Fields',
          order: 3,
          theme: 'Blizzard Fields',
          description: 'Low visibility and heavy gusts.',
          metadata: JSON.stringify({ points: 250, checkpoints: 3 }),
          createdAt: now,
          updatedAt: now,
        },
        {
          id: Sequelize.literal('UUID()'),
          name: 'Sunken Ice Forest',
          order: 4,
          theme: 'Sunken Ice Forest',
          description: 'Submerged trees and hidden hazards.',
          metadata: JSON.stringify({ points: 300, checkpoints: 3 }),
          createdAt: now,
          updatedAt: now,
        },
      ],
      {},
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('levels', null, {});
  },
};
