"use server";

import { getModel } from "@/lib/tarot/model";
import { interpret, type InterpretResult } from "@/lib/tarot/interpret";
import { isVisitorLimited, recordDraw } from "@/lib/tarot/session";

export async function requestReading(input: {
  worry: string;
  cardIds: number[];
}): Promise<InterpretResult> {
  return interpret(input, { model: getModel, isLimited: isVisitorLimited, recordDraw });
}
