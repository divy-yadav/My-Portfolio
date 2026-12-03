// Skiper 47 / Carousel_001 by @gurvinder-singh02, Skiper UI.
// Adapted from https://skiper-ui.com/registry/skiper47.json for the Development frame.
import React from 'react'
import { EffectCoverflow, A11y } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'
import 'swiper/css'
import 'swiper/css/effect-coverflow'

export function Skiper47({ items, onReady, onChange, onPreview, renderItem, reducedMotion }) {
  return <Swiper modules={[EffectCoverflow, A11y]} className="project-deck"
    effect="coverflow" centeredSlides slidesPerView="auto" loop grabCursor
    slideToClickedSlide speed={reducedMotion ? 0 : 450}
    coverflowEffect={{rotate: 0, stretch: '32%', depth: 235, modifier: 1, slideShadows: false}}
    onSwiper={onReady} onRealIndexChange={swiper => onChange(swiper.realIndex)}
    onClick={swiper => {
      if (swiper.allowClick && swiper.clickedSlide?.classList.contains('swiper-slide-active')) onPreview()
    }}
    aria-label="Development project previews">
    {items.map(project => <SwiperSlide key={project.id} aria-label={project.title}>
      {({ isActive }) => <div className="deck-card"
        role={isActive ? 'button' : undefined} tabIndex={isActive ? 0 : undefined}
        aria-label={isActive ? 'Open preview for ' + project.title : undefined}
        onKeyDown={event => {
          if (isActive && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            onPreview()
          }
        }}>{renderItem(project)}</div>}
    </SwiperSlide>)}
  </Swiper>
}
