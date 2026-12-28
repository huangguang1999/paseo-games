import { useSyncExternalStore } from "react";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import { SettingsAction, SettingsCard, SettingsSection, SettingsSwitch } from "@getpaseo/plugin/client/ui";
import { keptSounds } from "../web/device";
import { soundOf, type SoundKind } from "./sound";
import { useWords } from "./words";

const KINDS: readonly SoundKind[] = ["permission", "finished", "error"];

export function SoundSettings({ client }: { client: PluginClientContext }) {
  const t = useWords();
  const on = useSyncExternalStore(keptSounds.subscribe, keptSounds.read, keptSounds.read) === "on";
  return (
    <SettingsSection title={t("sounds")}>
      <SettingsCard>
        <SettingsSwitch label={t("sounds")} hint={t("soundHint")} value={on} onValueChange={(next) => keptSounds.write(next ? "on" : "off")} />
        {KINDS.map((kind) => <SettingsAction key={kind} label={t(kind)} actionLabel={t("preview")} onPress={() => void client.playAudio(soundOf(kind)).catch(() => {})} />)}
      </SettingsCard>
    </SettingsSection>
  );
}
