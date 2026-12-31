// The measured bottom of the collection buttons includes all non-room layout.
export function fitRoomHeight(roomHeight,menuBottom,viewportHeight,bottomPadding=10){
 return Math.max(160,Math.floor(roomHeight+viewportHeight-bottomPadding-menuBottom));
}
