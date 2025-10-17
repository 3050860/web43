"use client";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getLanguageJsonDataApi, getLanguageListApi } from '@/api/apiRoutes';
import { useDispatch } from 'react-redux';
import { setTranslations, setLanguage as setReduxLanguage } from '@/redux/reducers/translationSlice';
import { useRouter } from 'next/router';
import toast from 'react-hot-toast';

export function useLanguage() {
  const dispatch = useDispatch();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Query for available languages
  const { data: languages = [], isLoading, error } = useQuery({
    queryKey: ['languages'],
    queryFn: async () => {
      const response = await getLanguageListApi();
      if (!response?.data) {
        throw new Error('Invalid response from language list API');
      }
      return response.data.map(lang => ({
        id: lang.id,
        langCode: lang.code,
        language: lang.language,
        image: lang.image,
        isRtl: lang.is_rtl === "1"
      }));
    },
    staleTime: Infinity, // Languages don't change often
  });

  // Function to update URL with language parameter
  const updateUrlWithLanguage = (langCode) => {
    const currentQuery = { ...router.query };
    currentQuery.lang = langCode;
    
    router.replace(
      {
        pathname: router.pathname,
        query: currentQuery
      },
      undefined,
      { shallow: true }
    );
  };

  // Function to load translations
  const loadTranslations = async (langObject) => {
    try {
      // Try API first
      const apiResponse = await getLanguageJsonDataApi({
        language_code: langObject.langCode,
        platform: "web"
      });

      if (apiResponse?.data) {
        return apiResponse.data;
      }

      // Try static file
      const staticResponse = await fetch(`/translations/${langObject.langCode.toLowerCase()}.json`);
      if (staticResponse.ok) {
        return await staticResponse.json();
      }

      // Try English fallback
      if (langObject.langCode.toLowerCase() !== 'en') {
        const enResponse = await fetch('/translations/en.json');
        if (enResponse.ok) {
          return await enResponse.json();
        }
      }

      throw new Error('No translations found');
    } catch (error) {
      console.error('Error loading translations:', error);
      throw error;
    }
  };

  // Function to change language
  const changeLanguage = async (langCode) => {
    try {
      const langObject = languages.find(
        lang => lang.langCode.toLowerCase() === langCode.toLowerCase()
      );

      if (!langObject) {
        throw new Error('Language not found');
      }

      // Load translations first
      const translations = await loadTranslations(langObject);
      
      // Update everything in a batch
      dispatch(setReduxLanguage(langObject));
      dispatch(setTranslations(translations));
      updateUrlWithLanguage(langObject.langCode);
      
      // Update document direction
      document.documentElement.dir = langObject.isRtl ? "rtl" : "ltr";

      // Invalidate and refetch relevant queries
      await queryClient.invalidateQueries(['homePageData']);
      
      return true;
    } catch (error) {
      console.error('Error changing language:', error);
      toast.error('Error changing language. Please try again.');
      return false;
    }
  };

  return {
    languages,
    isLoading,
    error,
    changeLanguage
  };
}
