import devpanel from './devpanel.js';

export default {
    name: 'dev',
    aliases: ['developer'],
    description: 'Private UltraTech-MD developer dashboard',
    run: async (context) => devpanel.run(context)
};
