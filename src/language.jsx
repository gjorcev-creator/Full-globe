import { createContext, useContext } from "react";
import codes from "./country-codes.json";

const mk = {
  "GeoLens Globe": "GeoLens · Глобус",
  "GeoLens home": "Почетна на GeoLens",
  "Geopolitical atlas": "Геополитички атлас",
  "{count} mapped regions": "{count} региони на картата",
  "World atlas": "Светски атлас",
  "World": "Светска",
  "Diplomacy": "дипломатија",
  "Select a country to see its profile, news, official sources and analysis.": "Избери држава за да ги видиш нејзиниот профил, вестите, официјалните извори и анализата.",
  "Search countries": "Пребарај држави",
  "Matching countries": "Резултати од пребарувањето",
  "No countries match your search.": "Нема држави што одговараат на пребарувањето.",
  "Quick searches": "Брзи пребарувања",
  "Country boundaries could not load.": "Границите на државите не можеа да се вчитаат.",
  "Try again": "Обиди се повторно",
  "The 3D globe is unavailable on this device. Use country search to open a profile.": "3Д глобусот е недостапен на овој уред. Отвори профил преку пребарувањето.",
  "Interactive world globe": "Интерактивен глобус",
  "Global view": "Приказ на светот",
  "Globe controls": "Контроли на глобусот",
  "Zoom in": "Зумирај",
  "Zoom out": "Одзумирај",
  "Reset globe view": "Почетен приказ на глобусот",
  "Reset view": "Почетен приказ",
  "Drag to rotate": "Повлечи за вртење",
  "Scroll to zoom": "Лизгај за зумирање",
  "Pinch to zoom": "Зумирај со два прста",
  "Language": "Јазик",
  "Overview": "Преглед",
  "News & sources": "Вести и извори",
  "Analysis": "Анализа",
  "Some sections have limited source coverage.": "За некои секции има ограничен број извори.",
  "Live analysis is temporarily unavailable. Try again later.": "Анализата е привремено недостапна. Обиди се подоцна.",
  "There are not enough current sources to publish a brief.": "Нема доволно актуелни извори за објавување анализа.",
  "Sources for {label}": "Извори за {label}",
  "Summary": "Резиме",
  "Why it matters": "Зошто е важно",
  "Limits of the reporting": "Ограничувања на известувањето",
  "North Macedonia · State Statistical Office": "Северна Македонија · Државен завод за статистика",
  "{partner} · Official trade statistics": "{partner} · Официјална трговска статистика",
  "No verified product ranking is available for this source.": "Овој извор нема потврдено рангирање на производите.",
  "No verified product ranking is available.": "Нема потврдено рангирање на производите.",
  "Destination statistics": "Статистика од земјата на престој",
  "Macedonian official statistics": "Македонска официјална статистика",
  "International statistics": "Меѓународна статистика",
  "Statistics for {year}": "Статистика за {year}",
  "Reminder": "Потсетник",
  "Talking points": "Точки за разговор",
  "Select a partner country to see bilateral information with North Macedonia.": "Избери партнерска држава за да ги видиш билатералните информации за Северна Македонија.",
  "Talking points are shown in the partner’s profile.": "Точките за разговор се прикажани во профилот на партнерот.",
  "Reminder · North Macedonia and {partner}": "Потсетник · Северна Македонија и {partner}",
  "Political priorities": "Политички приоритети",
  "No verified findings are available for these priorities.": "Нема потврдени наоди за овие приоритети.",
  "Direct bilateral meetings": "Директни билатерални средби",
  "Meeting on {date}": "Средба на {date}",
  "No verified meeting details are available for the past two years.": "Нема потврдени податоци за средби во последните две години.",
  "Trade with North Macedonia": "Трговија со Северна Македонија",
  "Top exports from North Macedonia to {partner}": "Главни извозни производи од Северна Македонија во {partner}",
  "Top imports from {partner} into North Macedonia": "Главни увозни производи од {partner} во Северна Македонија",
  "Diaspora from Macedonia": "Дијаспора од Македонија",
  "No verified count for people from North Macedonia is available.": "Нема потврдена бројка за лица од Северна Македонија.",
  "General migration context": "Општ миграциски контекст",
  "These figures cover migrants from all origins.": "Овие бројки ги опфаќаат мигрантите од сите земји на потекло.",
  "General migration datasets": "Општи миграциски податоци",
  "Talking points · North Macedonia and {partner}": "Точки за разговор · Северна Македонија и {partner}",
  "Suggested counterparts": "Предложени соговорници",
  "No sourced talking points are available for this profile.": "Нема точки за разговор поткрепени со извори за овој профил.",
  "Analysis is paused because the provider quota has been reached. Available reporting is shown under News & sources.": "Анализата е паузирана бидејќи е достигнат лимитот на давателот на услугата. Достапните вести се во „Вести и извори“.",
  "Country profile": "Профил на државата",
  "Close country profile": "Затвори го профилот",
  "Country profile sections": "Секции на профилот",
  "Loading country profile…": "Се вчитува профилот…",
  "Loading the globe…": "Се вчитува глобусот…",
  "Loading the full analysis…": "Се вчитува целосната анализа…",
  "The full analysis couldn’t load.": "Целосната анализа не можеше да се вчита.",
  "We couldn’t load this country’s profile.": "Профилот на државата не можеше да се вчита.",
  "Some content is shown in its original language because translation is unavailable.": "Дел од содржината е прикажана на изворниот јазик бидејќи преводот е недостапен.",
  "This profile includes previously published analysis. Check source dates for the latest confirmed information.": "Профилот содржи претходно објавена анализа. Провери ги датумите на изворите за најновите потврдени информации.",
  "A country summary is unavailable.": "Резимето за државата е недостапно.",
  "Geopolitical news": "Геополитички вести",
  "Article analyses": "Анализи на медиумски текстови",
  "International news": "Меѓународни вести",
  "Local news in English": "Локални вести од медиуми на англиски",
  "Loading recent news…": "Се вчитуваат најновите вести…",
  "No recent international news was found.": "Не се пронајдени неодамнешни меѓународни вести.",
  "No recent local English-language news was found.": "Не се пронајдени неодамнешни локални вести на англиски.",
  "No news is available for this profile.": "Нема достапни вести за овој профил.",
  "Official sources": "Официјални извори",
  "No official sources are available for this profile.": "Нема достапни официјални извори за овој профил.",
  "Relations with the EU": "Односи со ЕУ",
  "EU analysis is unavailable.": "Анализата за ЕУ е недостапна.",
  "Relations with the United States": "Односи со САД",
  "US analysis is unavailable.": "Анализата за САД е недостапна.",
  "Relations with North Macedonia": "Односи со Северна Македонија",
  "North Macedonia analysis is unavailable.": "Анализата за Северна Македонија е недостапна.",
  "Media analysis": "Медиумска анализа",
  "Media analysis is unavailable.": "Медиумската анализа е недостапна.",
  "Confidence note": "Оценка на веродостојноста",
  "No confidence assessment is available.": "Нема достапна оценка на веродостојноста.",
  "No reminder has been added.": "Нема додаден потсетник.",
  "No talking points have been added.": "Нема додадени точки за разговор.",
};

export const LanguageContext = createContext(null);
export const useLocale = () => useContext(LanguageContext);

export function translate(language, phrase, values = {}) {
  const message = language === "mk" && Object.hasOwn(mk, phrase) ? mk[phrase] : phrase;
  return message.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
}

const regions = new Intl.DisplayNames(["mk"], { type: "region" });
const specialCountries = {
  Macedonia: "Македонија",
  "United States": "САД",
  "European Union": "Европската Унија",
  "Czech Republic": "Чешка",
  Antarctica: "Антарктик",
  England: "Англија",
  "French Southern and Antarctic Lands": "Француски јужни и антарктички територии",
  "Northern Cyprus": "Северен Кипар",
  Somaliland: "Сомалиленд",
  "Western Sahara": "Западна Сахара"
};

export function localizedCountry(name, language) {
  if (language === "en") return name === "Macedonia" ? "North Macedonia" : name;
  if (Object.hasOwn(specialCountries, name)) return specialCountries[name];
  return Object.hasOwn(codes, name) ? regions.of(codes[name]) : name;
}

export function LanguagePicker() {
  const { language, setLanguage, t } = useLocale();
  return <div className="language-picker" role="group" aria-label={t("Language")}>
    <button type="button" lang="mk" aria-label="Македонски" title="Македонски" aria-pressed={language === "mk"} onClick={() => setLanguage("mk")}><span aria-hidden="true">🇲🇰</span></button>
    <button type="button" lang="en" aria-label="English" title="English" aria-pressed={language === "en"} onClick={() => setLanguage("en")}><span aria-hidden="true">🇺🇸</span></button>
  </div>;
}
