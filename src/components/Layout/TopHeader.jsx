"use client";
import { setTheme } from "@/redux/reducers/themeSlice";
import { setLanguage as setReduxLanguage, setTranslations } from "@/redux/reducers/translationSlice";
import { useTheme } from "next-themes";
import React, { useState, useEffect } from "react";
import { RiMoonClearLine, RiSunLine, RiUserSettingsLine } from "react-icons/ri";
import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "./TranslationContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRouter } from "next/router";
import { getLanguageJsonDataApi, getLanguageListApi } from "@/api/apiRoutes";
import CustomImageTag from "../ReUseableComponents/CustomImageTag";
import CustomLink from "../ReUseableComponents/CustomLink";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";

const TopHeader = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const t = useTranslation();
  const router = useRouter();
  const webSettings = useSelector((state) => state?.settingsData?.settings?.web_settings);
  const currentLanguage = useSelector((state) => state.translation.currentLanguage);
  const selectedLanguage = useSelector((state) => state.translation.selectedLanguage?.langCode || currentLanguage?.langCode);

  const [isOpen, setIsOpen] = useState(false);
  const [languages, setLanguages] = useState([]);
  const [isLoadingLangs, setIsLoadingLangs] = useState(true);
  const [langError, setLangError] = useState(null);
  const { theme, setTheme: setNextTheme } = useTheme();

  const isBecomeProviderPage = router.pathname === "/become-provider";
  const isHomePage = router.pathname === "/";

  // Get available languages from API
  const fetchLanguages = async () => {
    try {
      setIsLoadingLangs(true);
      setLangError(null);

      const response = await getLanguageListApi();

      if (!response?.data) {
        throw new Error('Invalid response from language list API');
      }

      // Transform API data to match our format
      const apiLanguages = response.data.map(lang => ({
        id: lang.id,
        langCode: lang.code,
        language: lang.language,
        image: lang.image,
        isRtl: lang.is_rtl === "1"
      }));

      setLanguages(apiLanguages);
    } catch (error) {
      console.error("Failed to fetch languages:", error);
      setLangError(error.message);
    } finally {
      setIsLoadingLangs(false);
    }
  };

  useEffect(() => {
    fetchLanguages();
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setNextTheme(newTheme);
    dispatch(setTheme(newTheme));
  };

  const handleLanguageChange = async (value) => {
    try {
      setIsOpen(false);
      const langObject = languages.find(
        (lang) => lang.langCode.toLowerCase() === value.toLowerCase()
      );

      if (!langObject) {
        throw new Error('Language not found');
      }

      // First load translations
      const response = await getLanguageJsonDataApi({
        language_code: langObject.langCode,
        platform: "web"
      });

      if (response?.data) {
        // Update Redux state synchronously
        dispatch(setReduxLanguage(langObject));
        dispatch(setTranslations(response.data));
        
        // Update document direction
        document.documentElement.dir = langObject.isRtl ? "rtl" : "ltr";

        // Update URL
        const currentQuery = { ...router.query };
        currentQuery.lang = langObject.langCode;
        router.replace(
          {
            pathname: router.pathname,
            query: currentQuery
          },
          undefined,
          { shallow: true }
        );

        // Invalidate and refetch queries that depend on language
        await queryClient.invalidateQueries(['homePageData']);
      } else {
        throw new Error('No translation data received');
      }
    } catch (error) {
      console.error('Error changing language:', error);
      toast.error(t("errorLoadingTranslations"));
    }
  };

  const getCurrentLanguageDisplay = () => {
    if (isLoadingLangs) return t("loading");
    if (langError) return t("error");

    const lang = languages.find(
      (lang) => lang.langCode === selectedLanguage
    );
    
    if (lang) {
      return lang.language;
    }
    
    if (currentLanguage?.language) {
      return currentLanguage.language;
    }
    
    return t("selectLanguage");
  };

  useEffect(() => {
    if (isBecomeProviderPage && webSettings?.show_become_provider_page === false) {
      router.push("/");
    }
  }, [isBecomeProviderPage, webSettings, router]);

  return (
    <div className="hidden lg:block primary_bg_color text-white py-2 px-2 md:px-4 top-header">
      <div className="container mx-auto">
        <div className="flex gap-4 md:gap-1 justify-between w-full items-center md:space-y-0">
          <div className="hidden md:flex items-center justify-center gap-2">
            {webSettings?.show_become_provider_page && (
              <>
                <span>
                  <RiUserSettingsLine size={20} />
                </span>
                <CustomLink
                  href="/become-provider"
                  className="underline font-normal text-sm md:text-base"
                  title="become-provider"
                >
                  {t("becomeProvider")}
                </CustomLink>
              </>
            )}
          </div>

          <div className="flex items-center justify-between md:justify-end w-full md:w-auto space-x-4 rtl:space-x-reverse flex-row-reverse gap-2">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              {theme === "dark" ? (
                <RiMoonClearLine className="text-white" size={22} />
              ) : (
                <RiSunLine className="text-white" size={22} />
              )}

              <button
                onClick={toggleTheme}
                className="w-12 h-6 bg-[#FFFFFF52] rounded-full p-1 flex items-center justify-between cursor-pointer relative safari-fix"
              >
                <div
                  className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform absolute ${
                    theme === "dark"
                      ? "rtl:-translate-x-6 ltr:translate-x-6"
                      : "translate-x-0"
                  }`}
                ></div>
              </button>
            </div>

            {isHomePage && (
              <Select
                open={isOpen}
                onOpenChange={setIsOpen}
                value={selectedLanguage}
                onValueChange={handleLanguageChange}
                className="safari-select-fix"
              >
                <SelectTrigger
                  className="bg-transparent w-auto text-white border-none focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 hover:bg-white/10 transition-colors duration-200 rounded-md px-3 py-1.5 flex items-center gap-2"
                  onClick={() => setIsOpen(true)}
                >
                  {!isLoadingLangs && !langError && (
                    <CustomImageTag
                      src={
                        languages.find(lang => lang.langCode === selectedLanguage)?.image || 
                        currentLanguage?.image
                      }
                      alt={getCurrentLanguageDisplay()}
                      width={0}
                      height={0}
                      className="w-5 h-5 rounded-sm object-cover"
                    />
                  )}
                  <SelectValue className="font-medium">
                    {getCurrentLanguageDisplay()}
                  </SelectValue>
                </SelectTrigger>

                <SelectContent
                  className="z-[9999]"
                  onPointerDownOutside={() => setIsOpen(false)}
                >
                  {isLoadingLangs ? (
                    <SelectItem value="loading" disabled>
                      {t("loading")}...
                    </SelectItem>
                  ) : langError ? (
                    <SelectItem value="error" disabled className="text-red-500">
                      {t("errorLoadingLanguages")}
                    </SelectItem>
                  ) : (
                    languages.map((lang) => (
                      <SelectItem
                        key={lang.langCode}
                        value={lang.langCode}
                        className="cursor-pointer hover:bg-gray-100 hover:text-gray-900 flex flex-row items-center gap-2 w-full"
                      >
                        <div className="flex items-center gap-2">
                          <CustomImageTag
                            src={lang.image}
                            alt={lang.language}
                            width={0}
                            height={0}
                            className="mr-2 w-5 h-5"
                          />
                          <span>{lang.language}</span>
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopHeader;