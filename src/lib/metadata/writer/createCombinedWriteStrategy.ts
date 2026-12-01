import type { Song } from "@/models/Song";
import type { ITagData } from "@/kernel/contracts";
import type { IMetadataWriteStrategy } from "@/core/ports";

export function createCombinedWriteStrategy(
  ...strategies: IMetadataWriteStrategy[]
): IMetadataWriteStrategy {
  return {
    async write(id: string, updates: Partial<ITagData>) {
      let current: Song | null = null;

      for (const strategy of strategies) {
        const result = await strategy.write(id, current ?? updates);
        if (!result) return null;

        current = result;
      }

      return current;
    },
  };
}
