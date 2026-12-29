import { useSyncExternalStore } from "react";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import { SettingsCard, SettingsSection, SettingsSelect, SettingsSwitch } from "@getpaseo/plugin/client/ui";
import { SoundSettings } from "../chat";
import { useText } from "../strings";
import { keptFont, keptMode, keptReader, keptSeason, keptTime } from "../web/device";

export function SettingsScreen({ client }: { client: PluginClientContext }) {
  const t = useText();
  const mode = useSyncExternalStore(keptMode.subscribe, keptMode.read, keptMode.read);
  const time = useSyncExternalStore(keptTime.subscribe, keptTime.read, keptTime.read);
  const season = useSyncExternalStore(keptSeason.subscribe, keptSeason.read, keptSeason.read);
  const reader = useSyncExternalStore(keptReader.subscribe, keptReader.read, keptReader.read) === "on";
  const font = useSyncExternalStore(keptFont.subscribe, keptFont.read, keptFont.read);
  return (
    <>
      <SettingsSection title={t("look")}>
        <SettingsCard>
          <SettingsSelect label={t("mode")} hint={t("modeHint")} value={mode} onValueChange={keptMode.write}
            options={(["lite", "standard", "full"] as const).map((value) => ({ value, label: t(`modes.${value}`) }))} />
          <SettingsSelect label={t("time")} value={time} onValueChange={keptTime.write}
            options={(["day", "night", "clock"] as const).map((value) => ({ value, label: t(`times.${value}`) }))} />
          <SettingsSelect label={t("season")} value={season} onValueChange={keptSeason.write}
            options={(["calendar", "spring", "summer", "autumn", "winter"] as const).map((value) => ({ value, label: t(`seasons.${value}`) }))} />
          <SettingsSelect label={t("font")} hint={t("fontHint")} value={font} onValueChange={keptFont.write}
            options={(["pixel", "system"] as const).map((value) => ({ value, label: t(`fonts.${value}`) }))} />
          <SettingsSwitch label={t("reader")} hint={t("readerHint")} value={reader} onValueChange={(next) => keptReader.write(next ? "on" : "off")} />
        </SettingsCard>
      </SettingsSection>
      <SoundSettings client={client} />
    </>
  );
}
