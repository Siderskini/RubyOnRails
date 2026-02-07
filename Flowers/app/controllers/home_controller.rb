class HomeController < ApplicationController
  def index
    FlowerImporter.import! if Flower.count.zero?
  end
end
