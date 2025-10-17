"use client";
import React, { useEffect } from "react";
import HeroSlider from "./HeroSlider";
import HomeCategories from "./HomeCategories";
import NearbyProviders from "./NearbyProviders";
import TopRatedProviders from "./TopRatedProviders";
import HomeDivider from "../ReUseableComponents/HomeDivider";
import Banner from "../ReUseableComponents/Banner";
import HomeCommanSection from "./HomeCommanSection";
import RecentBookings from "./RecentBookings";
import Layout from "../Layout/Layout";
import { getHomeScreenDataApi } from "@/api/apiRoutes";
import { useDispatch, useSelector } from "react-redux";
import { clearCategories } from "@/redux/reducers/multiCategoriesSlice";
import { isLogin } from "@/utils/Helper";
import OngoingBookings from "./OngoingBookings";
import { setIsUpdatingLocation } from "@/redux/reducers/locationSlice";
import HomePageLayoutSkeleton from "../Skeletons/HomePageLayoutSkeleton";
import { useQuery } from '@tanstack/react-query';
import SomethingWentWrong from "../ReUseableComponents/Error/SomethingWentWrong";

const HomePage = () => {
  const dispatch = useDispatch();
  const isLoggedIn = isLogin();
  const locationData = useSelector((state) => state?.location);
  const currentLanguage = useSelector((state) => state?.translation?.currentLanguage);
  const currentLanguageCode = currentLanguage?.langCode;

  // React Query for home page data
  const { data: homePageData = [], isLoading, isError } = useQuery({
    queryKey: ['homePageData', locationData?.lat, locationData?.lng, isLoggedIn, currentLanguageCode],
    queryFn: async () => {
      try {
        const response = await getHomeScreenDataApi({
          latitude: locationData?.lat,
          longitude: locationData?.lng,
        });
        dispatch(clearCategories());

        // Reset the updating flag when home page data is loaded
        if (locationData.isUpdatingLocation) {
          dispatch(setIsUpdatingLocation(false));
        }

        return response?.data;
      } catch (error) {
        console.error("Error fetching home page data:", error);
        throw error;
      }
    },
    enabled: !!locationData?.lat && !!locationData?.lng,
    staleTime: 60 * 1000, // Data remains fresh for 1 minute
    notifyOnChangeProps: ['data', 'isLoading', 'isError'], // Only re-render for these changes
    cacheTime: 5 * 60 * 1000, // Cache persists for 5 minutes
    refetchOnWindowFocus: false, // Don't refetch when window regains focus
    refetchOnMount: false, // Don't refetch on component mount if data is cached
  });
  // Function to render each section
  const renderSection = (section, index) => {
    switch (section?.section_type) {
      case "partners":
        if (!section?.partners?.length) return null;
        return (
          <div key={`${section.section_type}-${index}`}>
            <NearbyProviders data={section} />
            <HomeDivider />
          </div>
        );

      case "top_rated_partner":
        if (!section?.partners?.length) return null;
        return (
          <div key={`${section.section_type}-${index}`}>
            <TopRatedProviders data={section} />
            <HomeDivider />
          </div>
        );

      case "sub_categories":
        if (!section?.sub_categories?.length) return null;
        return (
          <div key={`${section.section_type}-${index}`}>
            <HomeCommanSection data={section} />
            <HomeDivider />
          </div>
        );

      case "previous_order":
        if (!section?.previous_order?.length) return null;
        return (
          <div key={`${section.section_type}-${index}`}>
            <RecentBookings data={section} />
            <HomeDivider />
          </div>
        );
        
        case "ongoing_order":
          if (!section?.ongoing_order?.length) return null;
          return (
            <div key={`${section.section_type}-${index}`}>
            <OngoingBookings data={section} />
            <HomeDivider />
          </div>
        );
        
        case "near_by_provider":
          if (!section?.partners?.length) return null;
          return (
            <div key={`${section.section_type}-${index}`}>
            <NearbyProviders data={section} />
            <HomeDivider />
          </div>
        );
        
        case "banner":
          if (!section?.banner?.[0]?.web_banner_image) return null;
          return (
            <div key={`${section.section_type}-${index}`}>
            <Banner banner={section} />
            <HomeDivider />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Layout>
      {isLoading ? (
        <HomePageLayoutSkeleton />
      ) : isError ? (
        <SomethingWentWrong
        />
      ) : (
        <>
          <HeroSlider sliderData={homePageData?.sliders} />

          {homePageData?.categories?.length > 0 && (
            <HomeCategories categoriesData={homePageData?.categories} />
          )}

          {homePageData?.sections?.length > 0 && homePageData.sections.map(renderSection)}
        </>
      )}
    </Layout>
  );
};

export default HomePage;