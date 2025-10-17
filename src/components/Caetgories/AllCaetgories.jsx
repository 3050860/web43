"use client";
import { getCategoriesApi } from "@/api/apiRoutes";
import HomeCategoryCard from "@/components/Cards/HomeCategoryCard";
import Layout from "@/components/Layout/Layout";
import BreadCrumb from "@/components/ReUseableComponents/BreadCrumb";
import { useRouter } from "next/router";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addCategory,
  clearCategories,
} from "../../redux/reducers/multiCategoriesSlice";
import { useTranslation } from "../Layout/TranslationContext";
import HomeCategoryCardSkeleton from "../Skeletons/HomeCategoryCardSkeleton";
import NoDataFound from "../ReUseableComponents/Error/NoDataFound";
import { useQuery } from '@tanstack/react-query';
import MiniLoader from "../ReUseableComponents/MiniLoader";

const AllCategories = () => {
  const locationData = useSelector((state) => state?.location);
  const t = useTranslation();
  const router = useRouter();
  const dispatch = useDispatch();
  const [displayLimit, setDisplayLimit] = useState(8);

  // React Query for categories
  const {
    data: categoriesData,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery({
    queryKey: ['categories', locationData?.lat, locationData?.lng],
    queryFn: async () => {
     
      const response = await getCategoriesApi({
        latitude: locationData?.lat,
        longitude: locationData?.lng,
      });
      if (response.error === false) {
        return response;
      }
      throw new Error(response.message || 'Failed to fetch categories');
    },
    enabled: true, // Always enabled, we'll handle location check in the component
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000,
    retry: 2,
  });

  // Effect to refetch when location changes
  useEffect(() => {
    if (locationData?.lat && locationData?.lng) {
      refetch();
    }
  }, [locationData?.lat, locationData?.lng, refetch]);

  // Get total categories and displayed categories
  const allCategories = categoriesData?.data || [];
  const total = categoriesData?.total || 0;
  const displayedCategories = allCategories.slice(0, displayLimit);

  const handleRouteCategory = (category) => {
    dispatch(clearCategories());
    dispatch(addCategory(category));
    router.push(`/service/${category?.slug}`);
  };

  const handleLoadMore = () => {
    setDisplayLimit(allCategories.length);
  };

  // Show loading state when waiting for location or during API call
  const isInitialLoading = !locationData?.lat || !locationData?.lng || isLoading;

  return (
    <Layout>
      <BreadCrumb firstEle={t("allServices")} firstEleLink="/services" />
      <section className="all-categories">
        <div className="commanSec mt-12 flex flex-col items-start justify-center gap-6 w-full container mx-auto">
          <div className="Headlines flex flex-col w-full">
            <span className="text-2xl font-semibold">{t("allServices")}</span>
            <span className="description_color">
              {total} {total === 1 ? t("service") : t("services")}
            </span>
          </div>
        </div>
        
        <div className="commanDataSec light_bg_color md:p-4 w-full mt-6">
          <div className="container mx-auto py-6">
            {isInitialLoading ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {Array(12).fill(0).map((_, index) => (
                  <div key={index}>
                    <HomeCategoryCardSkeleton />
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="w-full h-[60vh] flex items-center justify-center">
                <NoDataFound
                  title={t("errorLoadingServices")}
                  desc={error?.message || t("pleaseRetryLater")}
                />
              </div>
            ) : !locationData?.lat || !locationData?.lng ? (
              <div className="w-full h-[60vh] flex items-center justify-center">
                <NoDataFound
                  title={t("locationRequired")}
                  desc={t("pleaseEnableLocation")}
                />
              </div>
            ) : displayedCategories.length > 0 ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {displayedCategories.map((category, index) => (
                  <div key={category.id || index}>
                    <HomeCategoryCard
                      data={category}
                      handleRouteCategory={handleRouteCategory}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="w-full h-[60vh] flex items-center justify-center">
                <NoDataFound
                  title={t("noServicesFound")}
                  desc={t("noServicesFoundText")}
                />
              </div>
            )}
          </div>
        </div>

        {displayedCategories.length < total && (
          <div className="loadmore my-6 flex items-center justify-center">
            <button
              onClick={handleLoadMore}
              className="light_bg_color primary_text_color py-3 px-8 rounded-xl"
              disabled={isLoading}
            >
              {isLoading ? <MiniLoader /> : t("loadMore")}
            </button>
          </div>
        )}
      </section>
    </Layout>
  );
};

export default AllCategories;