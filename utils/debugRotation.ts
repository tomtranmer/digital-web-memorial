// Diagnostic utilities for debugging rotation issues

export function debugRotation(memory: any, location: string) {
  console.log(`[${location}] Memory ID: ${memory.id}, Rotation: ${memory.rotation}, Type: ${typeof memory.rotation}`);
  
  if (memory.rotation && memory.rotation !== 0) {
    console.log(`[${location}] Applying rotation transform: rotate(${memory.rotation}deg)`);
  } else {
    console.log(`[${location}] No rotation applied (value: ${memory.rotation})`);
  }
}