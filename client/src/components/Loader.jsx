import "../styles/loader.css";

function Loader() {
  return (
    <div className="site-loader">
      <div className="loader-content">
        <img
          src="/load/load-fade.png"
          alt="Loading"
          className="site-loader-logo"
        />

        <div className="loader-progress">
          <div className="loader-progress-fill"></div>
        </div>
      </div>
    </div>
  );
}

export default Loader;