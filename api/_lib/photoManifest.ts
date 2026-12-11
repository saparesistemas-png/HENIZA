/**
 * Valida se uma evidência está declarada no manifesto persistido da OS.
 * O snapshot remoto usa stages[stage].photoSlots[].
 */
export function caseContainsPhotoId(
  snapshot: unknown,
  photoId: string,
  expectedStage?: string,
  expectedSlotId?: string
): boolean {
  if (!photoId || !snapshot || typeof snapshot !== 'object') return false;
  const stages = (snapshot as Record<string, unknown>).stages;
  if (!stages || typeof stages !== 'object' || Array.isArray(stages)) return false;

  return Object.entries(stages as Record<string, unknown>).some(([stageName, stage]) => {
    if (expectedStage && stageName !== expectedStage) return false;
    if (!stage || typeof stage !== 'object' || Array.isArray(stage)) return false;
    const slots = (stage as Record<string, unknown>).photoSlots;
    return Array.isArray(slots) && slots.some((slot) => {
      if (!slot || typeof slot !== 'object' || Array.isArray(slot)) return false;
      const item = slot as Record<string, unknown>;
      return item.photoId === photoId && (!expectedSlotId || item.slotId === expectedSlotId);
    });
  });
}
