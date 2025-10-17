import { getCategoriesApi, getProviders } from "@/api/apiRoutes";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import { FaSearch } from "react-icons/fa";
import { useSelector } from "react-redux";
import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import NearbyProviderCard from "../Cards/NearbyProviderCard";
import Layout from "../Layout/Layout";
import BreadCrumb from "../ReUseableComponents/BreadCrumb";
import NearbyProviderCardSkeleton from "../Skeletons/NearbyProviderCardSkeleton";
import MiniLoader from "../ReUseableComponents/MiniLoader";
import NoDataFound from "../ReUseableComponents/Error/NoDataFound";
import { useTranslation } from "../Layout/TranslationContext";
import { IoFilterOutline } from "react-icons/io5";
import CustomLink from "../ReUseableComponents/CustomLink";

const AllProviders = () => {
  const locationData = useSelector((state) => state?.location);
  const t = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState("popularity");
  const [category, setCategory] = useState();
  const limit = 9; // Number of providers per fetch
  const [filter, setFilter] = useState(false);

  // Categories Query
  const { data: categories = [] } = useQuery({
    queryKey: ['categories', locationData?.lat, locationData?.lng],
    queryFn: () => getCategoriesApi({
      latitude: locationData?.lat,
      longitude: locationData?.lng,
    }).then(res => res?.data),
    enabled: !!locationData?.lat && !!locationData?.lng,
    staleTime: Infinity, // Categories don't change often, cache them indefinitely
  });

  // Providers Infinite Query
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isFetching,
  } = useInfiniteQuery({
    queryKey: ['providers', locationData?.lat, locationData?.lng, sortOption, searchQuery, category],
    queryFn: async ({ pageParam = 0 }) => {
      const response = await getProviders({
        latitude: locationData?.lat,
        longitude: locationData?.lng,
        offset: pageParam,
        limit,
        filter: sortOption,
        search: searchQuery,
        category_id: category,
      });
      return response;
    },
    getNextPageParam: (lastPage, pages) => {
      const loadedItems = pages.length * limit;
      return loadedItems < lastPage?.total ? loadedItems : undefined;
    },
    enabled: !!locationData?.lat && !!locationData?.lng,
  });

  const handleSearchChange = (e) => setSearchQuery(e.target.value);
  const handleSortChange = (value) => setSortOption(value);
  const handleCategoryChange = (value) => setCategory(value);
  
  const handleSearch = () => {
    // The query will automatically refetch when searchQuery changes
  };

  // Calculate total providers and current count
  const totalProviders = data?.pages[0]?.total || 0;
  const currentProviders = data?.pages?.reduce((acc, page) => acc + (page?.data?.length || 0), 0) || 0;

  return (
    <Layout>
      <BreadCrumb firstEle={t("providers")} firstEleLink={"/providers"} />

      <section className="all-providers">
        <div className="commanSec mt-12 flex flex-col items-start justify-center gap-6 w-full container mx-auto">
          <div className="Headlines flex flex-col w-full">
            <span className="text-2xl font-semibold">{t("all_providers")}</span>
            <span className="description_color">
              {currentProviders} {t("of")} {totalProviders} {totalProviders === 1 ? t("provider") : t("providers")}
            </span>
          </div>

          {/* Search and Sort */}
          <div className={`filterSec flex items-center justify-between mt-4 gap-y-3 gap-x-4 md:gap-4 w-full relative flex-wrap ${filter ? 'h-28' : 'h-12'} md:h-full transition-all duration-300 overflow-hidden`}>
            {/* Search Input */}
            <div className="w-[50%] md:w-max flex items-center justify-between gap-2 px-4 py-2 border rounded-md description_color flex-grow">
              <div className="flex items-center gap-2 w-full">
                <FaSearch size={18} className="description_color" />
                <input
                  type="text"
                  placeholder={t("searchHere")}
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="w-full focus:outline-none bg-transparent"
                />
              </div>
              <div>
                <button
                  onClick={handleSearch}
                  className="absolute top-[9px] right-16 w-max md:w-auto md:relative md:top-0 md:right-0 md:block transition-all duration-300 border hover:border_color text-xs sm:text-base px-2 py-1 md:px-4 md:py-2 background_color hover:primary_bg_color description_color hover:text-white rounded-lg"
                >
                  {t("search")}
                </button>
              </div>
            </div>

            {/* Filter */}
            <div className="hidden md:flex items-center space-x-2 gap-2">
              <span className="description_color">{t("filter")}</span>
              <Select onValueChange={handleSortChange} value={sortOption}>
                <SelectTrigger className="w-[180px] px-4 py-2 border rounded-md description_color focus:outline-none focus:ring-0 focus:ring-transparent">
                  <SelectValue placeholder="Select Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="popularity">{t("popularity")}</SelectItem>
                  <SelectItem value="discount">
                    {t("dicountHightoLow")}
                  </SelectItem>
                  <SelectItem value="ratings">{t("ratings")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="light_bg_color primary_text_color p-2 rounded-lg cursor-pointer md:hidden" onClick={() => setFilter(!filter)}>
              <IoFilterOutline size={26} />
            </div>

            <div className="w-full flex items-center space-x-2 gap-2 p-2 rounded-2xl md:hidden light_bg_color primary_text_color">
              <span className="description_color">{t("filter")}</span>
              <Select onValueChange={handleSortChange} value={sortOption}>
                <SelectTrigger className="w-[180px] px-4 py-2 border rounded-md description_color focus:outline-none focus:ring-0 focus:ring-transparent">
                  <SelectValue placeholder="Select Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="popularity">{t("popularity")}</SelectItem>
                  <SelectItem value="discount">
                    {t("dicountHightoLow")}
                  </SelectItem>
                  <SelectItem value="ratings">{t("ratings")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Providers List */}
        <div className="commanDataSec light_bg_color p-4 w-full mt-6">
          <div className="container mx-auto py-6">
            {isLoading && !data?.pages?.length ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: limit }).map((_, index) => (
                  <NearbyProviderCardSkeleton key={index} />
                ))}
              </div>
            ) : data?.pages[0]?.data?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.pages.map((page) =>
                  page.data.map((provider, index) => (
                    <div key={provider.id || index}>
                      <CustomLink
                        href={`/provider-details/${provider?.slug}`}
                        title={provider?.name}
                      >
                        <NearbyProviderCard provider={provider} />
                      </CustomLink>
                    </div>
                  ))
                )}
              </div>
            ) : (
              // Empty State
              <div className="w-full h-[60vh] flex items-center justify-center">
                <NoDataFound
                  title={t("noProviderFound")}
                  desc={t("noProviderFoundText")}
                />
              </div>
            )}
          </div>
        </div>

        {/* Load More Button */}
        <div className="loadmore my-6 flex items-center justify-center">
          {hasNextPage && (
            <button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className={`${
                isFetchingNextPage
                  ? "primary_bg_color primary_text_color"
                  : "light_bg_color primary_text_color"
              } py-3 px-8 rounded-xl`}
            >
              {isFetchingNextPage ? <MiniLoader /> : t("loadMore")}
            </button>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default AllProviders;