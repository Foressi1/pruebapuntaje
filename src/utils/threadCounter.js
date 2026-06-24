async function countThreadsInRange(channel, startDate, endDate) {
  let count = 0;

  try {
    const active = await channel.threads.fetchActive();
    active.threads.forEach((thread) => {
      if (thread.createdAt >= startDate && thread.createdAt <= endDate) {
        count++;
      }
    });

    const archived = await channel.threads.fetchArchived({ fetchAll: true });
    archived.threads.forEach((thread) => {
      if (thread.createdAt >= startDate && thread.createdAt <= endDate) {
        count++;
      }
    });
  } catch (error) {
    console.error(error);
  }

  return count;
}

function getNextOccurrence(dayOfWeek, hourString) {
  const [hour, minute] = hourString.split(":").map(Number);
  const now = new Date();
  const result = new Date(now);

  result.setHours(hour, minute, 0, 0);

  const currentDay = result.getDay();
  const targetDay = dayOfWeek === 7 ? 0 : dayOfWeek;

  let daysToAdd = targetDay - currentDay;
  if (daysToAdd < 0 || (daysToAdd === 0 && now >= result)) {
    daysToAdd += 7;
  }

  result.setDate(result.getDate() + daysToAdd);
  return result;
}

module.exports = { countThreadsInRange, getNextOccurrence };
