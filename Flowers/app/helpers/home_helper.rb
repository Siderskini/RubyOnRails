module HomeHelper
  def flower_image_map
    image_dir = Rails.root.join("app/assets/images/flower_pics")
    known_files = Dir.glob(image_dir.join("*.png")).map { |path| File.basename(path) }
    null_image = asset_path("flower_pics/null.png")

    image_map = { "null" => null_image }

    Flower.distinct.pluck(:species, :color).each do |species, color|
      key = Flower.image_key(species, color)
      filename = "#{key}.png"
      image_map[key] = known_files.include?(filename) ? asset_path("flower_pics/#{filename}") : null_image
    end

    image_map
  end
end
