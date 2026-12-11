import { useHomeData } from "../../hooks/home/useHomeData";
import HomeHero from "./sections/HomeHero";
import HomeBands from "./sections/HomeBands";
import HomeAbout from "./sections/HomeAbout";
import HomeEvents from "./sections/HomeEvents";
import HomeStories from "./sections/HomeStories";
import HomeVideos from "./sections/HomeVideos";
import HomeNewsletter from "./sections/HomeNewsletter";
import HomeSocial from "./sections/HomeSocial";
import { MomentsBubble } from "../../components/moments/Moments";
import "./home.css";

export default function Home() {
  const home = useHomeData();

  return (
    <div className="home">
      <HomeHero settings={home.settings.data} />
      <MomentsBubble />
      <HomeBands />
      <HomeAbout />
      <HomeEvents
        events={home.events.data}
        loading={home.events.loading}
        error={home.events.error}
        onRetry={home.events.refetch}
      />
      <HomeStories
        posts={home.posts.data}
        loading={home.posts.loading}
        error={home.posts.error}
        onRetry={home.posts.refetch}
      />
      <HomeVideos
        videos={home.videos.data}
        loading={home.videos.loading}
        error={home.videos.error}
        onRetry={home.videos.refetch}
      />
      <HomeNewsletter />
      <HomeSocial
        stats={home.socialStats}
        instagram={home.instagram}
        tiktok={home.tiktok}
        youtube={home.youtube}
      />
    </div>
  );
}
