import { DateTime } from 'luxon';
import { config } from '../configuration/settings.js';

export function getCurrentTimeContext(zone = config.timezone || 'Africa/Nairobi') {
  const now = DateTime.now().setZone(zone);
  return {
    timezone: zone,
    date: now.toFormat('cccc, dd LLLL yyyy'),
    time: now.toFormat('HH:mm:ss'),
    iso: now.toISO()
  };
}

export function formatCurrentTimeContext(zone = config.timezone || 'Africa/Nairobi') {
  const current = getCurrentTimeContext(zone);
  return `Current local date: ${current.date}; current local time: ${current.time}; timezone: ${current.timezone}; ISO timestamp: ${current.iso}`;
}
