export const ROOM_IMAGE_LIBRARY = [
  'standard-garden-1.jpg',
  'standard-garden-2.jpg',
  'standard-garden-3.jpg',
  'standard-city-1.jpg',
  'standard-city-2.jpg',
  'standard-city-3.jpg',
  'deluxe-ocean-1.jpg',
  'deluxe-ocean-2.jpg',
  'deluxe-ocean-3.jpg',
  'deluxe-riverside-1.jpg',
  'deluxe-riverside-2.jpg',
  'deluxe-riverside-3.jpg',
  'suite-golden-1.jpg',
  'suite-golden-2.jpg',
  'suite-golden-3.jpg',
  'suite-heritage-1.jpg',
  'suite-heritage-2.jpg',
  'suite-heritage-3.jpg',
  'family-sunset-1.jpg',
  'family-sunset-2.jpg',
  'family-sunset-3.jpg',
  'family-villa-1.jpg',
  'family-villa-2.jpg',
  'family-villa-3.jpg',
  'vip-presidential-1.jpg',
  'vip-presidential-2.jpg',
  'vip-presidential-3.jpg',
  'vip-penthouse-1.jpg',
  'vip-penthouse-2.jpg',
  'vip-penthouse-3.jpg'
];

export function toRoomImagePath(fileName) {
  return `/images/rooms/${fileName}`;
}
