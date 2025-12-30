// Check Indian stock market (NSE/BSE) trading hours

export interface MarketStatus {
  isOpen: boolean;
  statusText: string;
  nextEvent: string;
}

export function getMarketStatus(): MarketStatus {
  const now = new Date();
  const istTimeString = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  const istDate = new Date(istTimeString);

  const day = istDate.getDay();
  const hours = istDate.getHours();
  const minutes = istDate.getMinutes();
  const currentTime = hours * 60 + minutes;

  const marketOpen = 9 * 60 + 15;
  const marketClose = 15 * 60 + 30;

  if (day === 0 || day === 6) {
    const nextMonday = getNextMonday(istDate);
    return {
      isOpen: false,
      statusText: 'Market Closed',
      nextEvent: `Opens ${nextMonday}`,
    };
  }

  if (currentTime >= marketOpen && currentTime < marketClose) {
    const closeTime = formatTime(15, 30);
    return {
      isOpen: true,
      statusText: 'Market Open',
      nextEvent: `Closes at ${closeTime}`,
    };
  }

  if (currentTime < marketOpen) {
    const openTime = formatTime(9, 15);
    return {
      isOpen: false,
      statusText: 'Pre-Market',
      nextEvent: `Opens at ${openTime}`,
    };
  } else {
    const nextDay = day === 5 ? 'Monday' : 'tomorrow';
    const openTime = formatTime(9, 15);
    return {
      isOpen: false,
      statusText: 'Market Closed',
      nextEvent: `Opens ${nextDay} at ${openTime}`,
    };
  }
}

function formatTime(hours: number, minutes: number): string {
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
  const displayMinutes = minutes.toString().padStart(2, '0');
  return `${displayHours}:${displayMinutes} ${period}`;
}

function getNextMonday(currentDate: Date): string {
  const daysUntilMonday = (8 - currentDate.getDay()) % 7 || 7;
  const nextMonday = new Date(currentDate);
  nextMonday.setDate(currentDate.getDate() + daysUntilMonday);

  return `Monday at ${formatTime(9, 15)}`;
}

export function getMarketStatusColor(isOpen: boolean): string {
  return isOpen
    ? 'bg-green-50 border-green-200 text-green-800'
    : 'bg-gray-50 border-gray-200 text-gray-600';
}

export function getMarketStatusBadgeColor(isOpen: boolean): string {
  return isOpen
    ? 'bg-green-500'
    : 'bg-gray-400';
}
