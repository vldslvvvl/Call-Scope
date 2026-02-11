export const ArrowIcon = ({ className = "w-[18px] h-[18px]", ...props }) => (
  <svg
    width="23"
    height="22"
    viewBox="0 0 23 22"
    fill="none"
    className={className}
    {...props}
  >
    <path
      d="M14.9043 5L8.9043 11L14.9043 17"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

// Иконка поиска
export const SearchIcon = ({ className = "w-[18px] h-[18px]", ...props }) => (
  <svg
    width="19"
    height="18"
    viewBox="0 0 19 18"
    fill="none"
    className={className}
    {...props}
  >
    <path
      d="M8.4043 12.75C11.3038 12.75 13.6543 10.3995 13.6543 7.5C13.6543 4.60051 11.3038 2.25 8.4043 2.25C5.5048 2.25 3.1543 4.60051 3.1543 7.5C3.1543 10.3995 5.5048 12.75 8.4043 12.75Z"
      stroke="currentColor"
      strokeWidth="1.22727"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12.1543 11.25L16.6543 15.75"
      stroke="currentColor"
      strokeWidth="1.22727"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// Иконка фильтра
export const FilterIcon = ({ className = "w-[20px] h-[20px]", ...props }) => (
  <svg
    width="23"
    height="22"
    viewBox="0 0 23 22"
    fill="none"
    className={className}
    {...props}
  >
    <path
      d="M16.0064 5.51242H7.14936C6.25467 5.51242 5.80733 5.51242 5.52938 5.7732C5.25143 6.03397 5.25143 6.45368 5.25143 7.2931V7.72951C5.25143 8.38609 5.25143 8.71438 5.41567 8.98653C5.5799 9.25868 5.87995 9.42758 6.48004 9.76539L8.32294 10.8028C8.72557 11.0295 8.92688 11.1428 9.07103 11.2679C9.3712 11.5285 9.55599 11.8348 9.63973 12.2103C9.67994 12.3907 9.67994 12.6017 9.67994 13.0238L9.67994 14.7126C9.67994 15.288 9.67994 15.5757 9.83932 15.8C9.99869 16.0243 10.2818 16.135 10.8479 16.3563C12.0364 16.8209 12.6306 17.0532 13.0532 16.7889C13.4758 16.5246 13.4758 15.9206 13.4758 14.7126V13.0238C13.4758 12.6017 13.4758 12.3907 13.516 12.2103C13.5997 11.8348 13.7845 11.5285 14.0847 11.2679C14.2288 11.1428 14.4302 11.0295 14.8328 10.8028L16.6757 9.76539C17.2758 9.42758 17.5758 9.25868 17.7401 8.98653C17.9043 8.71438 17.9043 8.38609 17.9043 7.72951V7.2931C17.9043 6.45368 17.9043 6.03397 17.6264 5.7732C17.3484 5.51242 16.9011 5.51242 16.0064 5.51242Z"
      stroke="currentColor"
      strokeWidth="1.5"
    />
  </svg>
);

// Иконка сообщений
export const MessageIcon = ({ className = "w-[20px] h-[20px]", ...props }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    {...props}
  >
    <path
      d="M18.3333 9.23333C18.3333 13.6083 14.6083 17.3333 10.2333 17.3333C8.56667 17.3333 7.01667 16.85 5.75 16.0167L1.66667 17.3333L3.08333 13.4167C2.25 12.15 1.66667 10.7333 1.66667 9.23333C1.66667 4.85833 5.39167 1.13333 9.76667 1.13333C14.1417 1.13333 17.8667 4.85833 17.8667 9.23333H18.3333Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
