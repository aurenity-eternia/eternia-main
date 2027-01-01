import { useState } from "react";
import { UserRound } from "lucide-react";

export default function ProfileAvatar({ user, src, className = "", size = 36 }) {
  const photoUrl = src ?? user?.profilePhotoUrl ?? user?.profile_photo_url ?? "";
  const [failedPhotoUrl, setFailedPhotoUrl] = useState("");

  if (!photoUrl || failedPhotoUrl === photoUrl) {
    return (
      <span
        className={`${className} pme-default-avatar`}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <UserRound size={Math.round(size * 0.52)} strokeWidth={1.9} />
      </span>
    );
  }

  return (
    <img
      className={className}
      src={photoUrl}
      alt=""
      style={{ width: size, height: size, objectFit: "cover" }}
      onError={() => setFailedPhotoUrl(photoUrl)}
    />
  );
}
